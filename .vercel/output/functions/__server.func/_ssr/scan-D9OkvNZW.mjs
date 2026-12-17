import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/scan-D9OkvNZW.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
function median(nums) {
	if (!nums.length) return 0;
	const s = [...nums].sort((a, b) => a - b);
	const m = Math.floor(s.length / 2);
	return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function body(c) {
	return Math.abs(c.c - c.o);
}
function wickLower(c) {
	return Math.min(c.o, c.c) - c.l;
}
function wickUpper(c) {
	return c.h - Math.max(c.o, c.c);
}
function biasOf(candles) {
	if (candles.length < 20) return "flat";
	const last = candles[candles.length - 1];
	const slice = candles.slice(-20);
	const ema = slice.reduce((a, c) => a + c.c, 0) / slice.length;
	const drift = (last.c - candles[candles.length - 20].c) / candles[candles.length - 20].c;
	if (last.c > ema && drift > .002) return "long";
	if (last.c < ema && drift < -.002) return "short";
	return "flat";
}
function analyze(candles, timeframe) {
	if (candles.length < 40) return null;
	const closed = candles;
	const last = closed[closed.length - 1];
	let best = null;
	const start = Math.max(12, closed.length - 48);
	const end = closed.length - 2;
	for (let i = end; i >= start; i--) {
		const imp = closed[i];
		const med = median(closed.slice(Math.max(0, i - 20), i).map(body)) || body(imp);
		if (body(imp) < med * 1.45) continue;
		if (body(imp) < (imp.h - imp.l) * .45) continue;
		best = {
			idx: i,
			scoreHint: body(imp) / med
		};
		break;
	}
	if (!best) return null;
	const i = best.idx;
	const imp = closed[i];
	const bull = imp.c > imp.o;
	let baseStart = i - 1;
	let guard = 0;
	while (baseStart > 2 && guard < 5) {
		if (body(closed[baseStart]) > body(imp) * .55) break;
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
	if (height <= 0 || height / imp.c > .08) return null;
	const prior = closed.slice(Math.max(0, baseStart - 8), baseStart);
	const priorMove = prior.length ? prior[prior.length - 1].c - prior[0].o : 0;
	let kind;
	if (bull) kind = priorMove < 0 ? "DBR" : "RBR";
	else kind = priorMove > 0 ? "RBD" : "DBD";
	const side = bull ? "long" : "short";
	const lookback = closed.slice(Math.max(0, baseStart - 16), baseStart);
	const swingHigh = lookback.length ? Math.max(...lookback.map((c) => c.h)) : zoneHigh;
	const swingLow = lookback.length ? Math.min(...lookback.map((c) => c.l)) : zoneLow;
	const bos = bull ? imp.c > swingHigh : imp.c < swingLow;
	let touches = 0;
	for (let k = i + 1; k < closed.length - 1; k++) {
		const c = closed[k];
		if (c.l <= zoneHigh && c.h >= zoneLow) touches++;
	}
	const fresh = touches <= 1;
	const buf = height * .15;
	const entry = last.c;
	const stop = bull ? zoneLow - buf : zoneHigh + buf;
	const risk = Math.abs(entry - stop);
	if (risk <= 0) return null;
	const after = closed.slice(i, closed.length);
	const roomHigh = Math.max(...after.map((c) => c.h), swingHigh);
	const roomLow = Math.min(...after.map((c) => c.l), swingLow);
	const measured = risk * 3;
	const target = bull ? Math.max(entry + measured, roomHigh > entry ? roomHigh : entry + measured) : Math.min(entry - measured, roomLow < entry ? roomLow : entry - measured);
	const rr = Math.abs(target - entry) / risk;
	const rrOk = rr >= 2.4;
	const probe = closed.slice(-3).find((c) => bull ? c.l < zoneLow + height * .25 : c.h > zoneHigh - height * .25);
	const swept = Boolean(probe && (bull ? probe.l <= zoneLow + height * .35 && probe.c >= zoneLow : probe.h >= zoneHigh - height * .35 && probe.c <= zoneHigh));
	let confirmation = null;
	const conf = last;
	const rng = conf.h - conf.l || 1e-9;
	const b = body(conf);
	const bullish = conf.c >= conf.o;
	if (bull && swept && bullish) {
		if (wickLower(conf) >= b * 2 && wickLower(conf) > rng * .45) confirmation = "pin";
		else if (wickLower(conf) >= rng * .55) confirmation = "tail";
		else if (b / rng < .18) confirmation = "doji";
		else if (closed.length > 2) {
			const prev = closed[closed.length - 2];
			if (conf.c > prev.o && conf.o <= prev.c && prev.c < prev.o) confirmation = "engulf";
		}
	}
	if (!bull && swept && !bullish) {
		if (wickUpper(conf) >= b * 2 && wickUpper(conf) > rng * .45) confirmation = "pin";
		else if (wickUpper(conf) >= rng * .55) confirmation = "tail";
		else if (b / rng < .18) confirmation = "doji";
		else if (closed.length > 2) {
			const prev = closed[closed.length - 2];
			if (conf.c < prev.o && conf.o >= prev.c && prev.c > prev.o) confirmation = "engulf";
		}
	}
	const displacement = best.scoreHint >= 1.45;
	const checks = {
		displacement,
		fresh,
		bos,
		rr: rrOk
	};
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
		price: last.c
	};
}
function detectOnTimeframes(symbol, quoteVolume, changePct, series) {
	const bias1h = biasOf(series["1H"]);
	const bias30 = biasOf(series["30m"]);
	const out = [];
	[
		"5m",
		"30m",
		"1H"
	].forEach((tf) => {
		const found = analyze(series[tf], tf);
		if (!found) return;
		const agrees30 = bias30 === "flat" || bias30 === found.side;
		const agrees1h = bias1h === "flat" || bias1h === found.side;
		let strength = "scalp";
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
			aligned
		});
	});
	return out;
}
var STABLES = /* @__PURE__ */ new Set([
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
	"USDG"
]);
async function getJson(url) {
	const res = await fetch(url, { headers: { accept: "application/json" } });
	if (!res.ok) throw new Error(`بازار پاسخ نداد (${res.status})`);
	return await res.json();
}
function toCandles(rows) {
	return rows.map((r) => ({
		t: Number(r[0]),
		o: Number(r[1]),
		h: Number(r[2]),
		l: Number(r[3]),
		c: Number(r[4]),
		v: Number(r[5]),
		confirm: r[8]
	})).filter((c) => c.confirm === "1").map(({ confirm: _c, ...rest }) => rest).sort((a, b) => a.t - b.t);
}
function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
function createLimiter(limit) {
	let active = 0;
	const queue = [];
	const pump = () => {
		while (active < limit && queue.length) {
			active += 1;
			queue.shift()?.();
		}
	};
	return function limitRun(fn) {
		return new Promise((resolve, reject) => {
			queue.push(() => {
				fn().then(resolve, reject).finally(() => {
					active -= 1;
					pump();
				});
			});
			pump();
		});
	};
}
var limitRun = createLimiter(8);
async function getCandles(instId, bar) {
	const url = `https://www.okx.com/api/v5/market/candles?instId=${instId}&bar=${bar}&limit=120`;
	for (let attempt = 0; attempt < 6; attempt++) {
		try {
			const json = await limitRun(() => getJson(url));
			if (!json.code || json.code === "0") return toCandles(json.data ?? []);
		} catch {}
		await sleep(180 * (attempt + 1));
	}
	return [];
}
var BARS = [
	"5m",
	"30m",
	"1H"
];
var scanMarket_createServerFn_handler = createServerRpc({
	id: "3c1919544c5f10df2794213d8ec386f648a62b56b633cb31284d17fbd6b6603e",
	name: "scanMarket",
	filename: "src/lib/scanner/scan.ts"
}, (opts) => scanMarket.__executeServer(opts));
var scanMarket = createServerFn({ method: "GET" }).handler(scanMarket_createServerFn_handler, async () => {
	const ranked = (await getJson("https://www.okx.com/api/v5/market/tickers?instType=SPOT")).data.filter((t) => t.instId.endsWith("-USDT")).filter((t) => !STABLES.has(t.instId.replace("-USDT", ""))).sort((a, b) => Number(b.volCcy24h) - Number(a.volCcy24h)).slice(0, 100);
	const setups = (await Promise.all(ranked.map(async (ticker) => {
		const series = {};
		await Promise.all(BARS.map(async (bar) => {
			series[bar] = await getCandles(ticker.instId, bar);
		}));
		const open = Number(ticker.open24h) || Number(ticker.last);
		const changePct = open ? (Number(ticker.last) - open) / open * 100 : 0;
		return detectOnTimeframes(ticker.instId, Number(ticker.volCcy24h), changePct, series);
	}))).flat().sort((a, b) => {
		const rank = (s) => (s.status === "signal" ? 2 : 0) + (s.strength === "strong" ? 2 : s.strength === "medium" ? 1 : 0);
		return rank(b) - rank(a) || b.rr - a.rr;
	});
	return {
		scannedAt: Date.now(),
		universe: ranked.length,
		source: "OKX spot",
		setups,
		note: "۱۰۰ ارز برتر پرنقدینگی USDT. بایننس از این منطقه در دسترس نیست؛ داده از OKX است."
	};
});
export { scanMarket_createServerFn_handler };
