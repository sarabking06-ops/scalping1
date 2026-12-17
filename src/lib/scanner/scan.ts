import { createServerFn } from "@tanstack/react-start";
import { detectOnTimeframes } from "./detect";
import type { Candle, ScanPayload, Timeframe } from "./types";

const STABLES = new Set([
  "USDC",
  "USDT",
  "DAI",
  "FDUSD",
  "TUSD",
  "USDE",
  "USD1",
  "RLUSD",
  "EUR",
  "PYUSD",
  "USDG",
]);

type OkxCandle = [string, string, string, string, string, string, string, string, string];

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`بازار پاسخ نداد (${res.status})`);
  return (await res.json()) as T;
}

function toCandles(rows: OkxCandle[]): Candle[] {
  return rows
    .map((r) => ({
      t: Number(r[0]),
      o: Number(r[1]),
      h: Number(r[2]),
      l: Number(r[3]),
      c: Number(r[4]),
      v: Number(r[5]),
      confirm: r[8],
    }))
    .filter((c) => c.confirm === "1")
    .map(({ confirm: _c, ...rest }) => rest)
    .sort((a, b) => a.t - b.t);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createLimiter(limit: number) {
  let active = 0;
  const queue: (() => void)[] = [];
  const pump = () => {
    while (active < limit && queue.length) {
      active += 1;
      const run = queue.shift();
      run?.();
    }
  };
  return function limitRun<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      queue.push(() => {
        fn()
          .then(resolve, reject)
          .finally(() => {
            active -= 1;
            pump();
          });
      });
      pump();
    });
  };
}

const limitRun = createLimiter(8);

async function getCandles(instId: string, bar: Timeframe): Promise<Candle[]> {
  const url = `https://www.okx.com/api/v5/market/candles?instId=${instId}&bar=${bar}&limit=120`;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const json = await limitRun(() => getJson<{ code?: string; data?: OkxCandle[] }>(url));
      if (!json.code || json.code === "0") return toCandles(json.data ?? []);
    } catch {
      // rate limit or a dropped response — try again before giving up on this pair
    }
    await sleep(180 * (attempt + 1));
  }
  return [];
}

const BARS: Timeframe[] = ["5m", "30m", "1H"];

export const scanMarket = createServerFn({ method: "GET" }).handler(async (): Promise<ScanPayload> => {
  const tickers = await getJson<{
    code: string;
    data: { instId: string; volCcy24h: string; last: string; open24h: string }[];
  }>("https://www.okx.com/api/v5/market/tickers?instType=SPOT");

  const ranked = tickers.data
    .filter((t) => t.instId.endsWith("-USDT"))
    .filter((t) => !STABLES.has(t.instId.replace("-USDT", "")))
    .sort((a, b) => Number(b.volCcy24h) - Number(a.volCcy24h))
    .slice(0, 100);

  const setupsNested = await Promise.all(
    ranked.map(async (ticker) => {
      const series = {} as Record<Timeframe, Candle[]>;
      await Promise.all(
        BARS.map(async (bar) => {
          series[bar] = await getCandles(ticker.instId, bar);
        }),
      );
      const open = Number(ticker.open24h) || Number(ticker.last);
      const changePct = open ? ((Number(ticker.last) - open) / open) * 100 : 0;
      return detectOnTimeframes(ticker.instId, Number(ticker.volCcy24h), changePct, series);
    }),
  );

  const setups = setupsNested
    .flat()
    .sort((a, b) => {
      const rank = (s: typeof a) => (s.status === "signal" ? 2 : 0) + (s.strength === "strong" ? 2 : s.strength === "medium" ? 1 : 0);
      return rank(b) - rank(a) || b.rr - a.rr;
    });

  return {
    scannedAt: Date.now(),
    universe: ranked.length,
    source: "OKX spot",
    setups,
    note: "۱۰۰ ارز برتر پرنقدینگی USDT. بایننس از این منطقه در دسترس نیست؛ داده از OKX است.",
  };
});
