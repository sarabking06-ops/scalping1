import type { Candle, Setup, Side, Timeframe, ZoneKind } from "./types";

function median(nums: number[]) {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

function body(c: Candle) {
  return Math.abs(c.c - c.o);
}

function wickLower(c: Candle) {
  return Math.min(c.o, c.c) - c.l;
}

function wickUpper(c: Candle) {
  return c.h - Math.max(c.o, c.c);
}

function biasOf(candles: Candle[]): Side | "flat" {
  if (candles.length < 20) return "flat";
  const last = candles[candles.length - 1]!;
  const slice = candles.slice(-20);
  const ema = slice.reduce((a, c) => a + c.c, 0) / slice.length;
  const drift = (last.c - candles[candles.length - 20]!.c) / candles[candles.length - 20]!.c;
  if (last.c > ema && drift > 0.002) return "long";
  if (last.c < ema && drift < -0.002) return "short";
  return "flat";
}

type Found = Omit<Setup, "bias1h" | "bias30" | "strength" | "aligned" | "quoteVolume" | "changePct" | "symbol" | "base">;

function analyze(candles: Candle[], timeframe: Timeframe): Found | null {
  if (candles.length < 40) return null;
  const closed = candles;
  const last = closed[closed.length - 1]!;

  let best: { idx: number; scoreHint: number } | null = null;
  const start = Math.max(12, closed.length - 48);
  const end = closed.length - 2;
  for (let i = end; i >= start; i--) {
    const imp = closed[i]!;
    const prevBodies = closed.slice(Math.max(0, i - 20), i).map(body);
    const med = median(prevBodies) || body(imp);
    if (body(imp) < med * 1.45) continue;
    if (body(imp) < (imp.h - imp.l) * 0.45) continue;
    best = { idx: i, scoreHint: body(imp) / med };
    break;
  }
  if (!best) return null;

  const i = best.idx;
  const imp = closed[i]!;
  const bull = imp.c > imp.o;

  let baseStart = i - 1;
  let guard = 0;
  while (baseStart > 2 && guard < 5) {
    const b = closed[baseStart]!;
    if (body(b) > body(imp) * 0.55) break;
    baseStart--;
    guard++;
  }
  baseStart = Math.min(baseStart + 1, i - 1);
  if (baseStart >= i) baseStart = i - 1;
  const base = closed.slice(baseStart, i);
  if (!base.length) return null;

  const zoneHigh = Math.max(...base.map((c) => c.h));
  const zoneLow = Math.min(...base.map((c) => c.l));
  const height = zoneHigh - zoneLow;
  if (height <= 0 || height / imp.c > 0.08) return null;

  const prior = closed.slice(Math.max(0, baseStart - 8), baseStart);
  const priorMove = prior.length ? prior[prior.length - 1]!.c - prior[0]!.o : 0;
  let kind: ZoneKind;
  if (bull) kind = priorMove < 0 ? "DBR" : "RBR";
  else kind = priorMove > 0 ? "RBD" : "DBD";
  const side: Side = bull ? "long" : "short";

  const lookback = closed.slice(Math.max(0, baseStart - 16), baseStart);
  const swingHigh = lookback.length ? Math.max(...lookback.map((c) => c.h)) : zoneHigh;
  const swingLow = lookback.length ? Math.min(...lookback.map((c) => c.l)) : zoneLow;
  const bos = bull ? imp.c > swingHigh : imp.c < swingLow;

  let touches = 0;
  for (let k = i + 1; k < closed.length - 1; k++) {
    const c = closed[k]!;
    const overlaps = c.l <= zoneHigh && c.h >= zoneLow;
    if (overlaps) touches++;
  }
  const fresh = touches <= 1;

  const buf = height * 0.15;
  const entry = last.c;
  const stop = bull ? zoneLow - buf : zoneHigh + buf;
  const risk = Math.abs(entry - stop);
  if (risk <= 0) return null;

  const after = closed.slice(i, closed.length);
  const roomHigh = Math.max(...after.map((c) => c.h), swingHigh);
  const roomLow = Math.min(...after.map((c) => c.l), swingLow);
  const measured = risk * 3;
  const target = bull
    ? Math.max(entry + measured, roomHigh > entry ? roomHigh : entry + measured)
    : Math.min(entry - measured, roomLow < entry ? roomLow : entry - measured);
  const reward = Math.abs(target - entry);
  const rr = reward / risk;
  const rrOk = rr >= 2.4;

  const recent = closed.slice(-3);
  const probe = recent.find((c) => (bull ? c.l < zoneLow + height * 0.25 : c.h > zoneHigh - height * 0.25));
  const swept = Boolean(
    probe && (bull ? probe.l <= zoneLow + height * 0.35 && probe.c >= zoneLow : probe.h >= zoneHigh - height * 0.35 && probe.c <= zoneHigh),
  );

  let confirmation: Found["confirmation"] = null;
  const conf = last;
  const rng = conf.h - conf.l || 1e-9;
  const b = body(conf);
  const bullish = conf.c >= conf.o;
  if (bull && swept && bullish) {
    if (wickLower(conf) >= b * 2 && wickLower(conf) > rng * 0.45) confirmation = "pin";
    else if (wickLower(conf) >= rng * 0.55) confirmation = "tail";
    else if (b / rng < 0.18) confirmation = "doji";
    else if (closed.length > 2) {
      const prev = closed[closed.length - 2]!;
      if (conf.c > prev.o && conf.o <= prev.c && prev.c < prev.o) confirmation = "engulf";
    }
  }
  if (!bull && swept && !bullish) {
    if (wickUpper(conf) >= b * 2 && wickUpper(conf) > rng * 0.45) confirmation = "pin";
    else if (wickUpper(conf) >= rng * 0.55) confirmation = "tail";
    else if (b / rng < 0.18) confirmation = "doji";
    else if (closed.length > 2) {
      const prev = closed[closed.length - 2]!;
      if (conf.c < prev.o && conf.o >= prev.c && prev.c > prev.o) confirmation = "engulf";
    }
  }

  const displacement = best.scoreHint >= 1.45;
  const checks = { displacement, fresh, bos, rr: rrOk };
  const score = Number(displacement) + Number(fresh) + Number(bos) + Number(rrOk);
  if (score < 3) return null;
  if (!fresh) return null;

  const status = confirmation && swept && score === 4 ? "signal" : "watch";
  if (status === "watch" && score < 4) return null;

  return {
    id: `${timeframe}-${i}-${kind}`,
    timeframe,
    kind,
    side,
    status,
    score,
    checks,
    confirmation,
    swept,
    entry,
    stop,
    target,
    rr: Math.round(rr * 10) / 10,
    zoneLow,
    zoneHigh,
    price: last.c,
  };
}

export function detectOnTimeframes(
  symbol: string,
  quoteVolume: number,
  changePct: number,
  series: Record<Timeframe, Candle[]>,
): Setup[] {
  const bias1h = biasOf(series["1H"]);
  const bias30 = biasOf(series["30m"]);
  const out: Setup[] = [];
  (["5m", "30m", "1H"] as Timeframe[]).forEach((tf) => {
    const found = analyze(series[tf], tf);
    if (!found) return;
    const agrees30 = bias30 === "flat" || bias30 === found.side;
    const agrees1h = bias1h === "flat" || bias1h === found.side;
    let strength: Setup["strength"] = "scalp";
    if (found.timeframe === "5m" && agrees30 && agrees1h && bias1h === found.side) strength = "strong";
    else if (agrees30 || agrees1h) strength = found.timeframe === "5m" ? "medium" : "strong";
    else strength = "scalp";
    const aligned = agrees30 && agrees1h;
    out.push({
      ...found,
      id: `${symbol}-${found.id}`,
      symbol,
      base: symbol.replace("-USDT", ""),
      quoteVolume,
      changePct,
      bias1h,
      bias30,
      strength,
      aligned,
    });
  });
  return out;
}
