import { r as __toESM } from "../_runtime.mjs";
import { Gt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Activity, i as Bell, n as ShieldCheck, r as RefreshCw } from "../_libs/lucide-react.mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-hHIzLWLz.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var scanMarket = createServerFn({ method: "GET" }).handler(createSsrRpc("3c1919544c5f10df2794213d8ec386f648a62b56b633cb31284d17fbd6b6603e"));
var TF_LABEL = {
	"5m": "۵ دقیقه",
	"30m": "۳۰ دقیقه",
	"1H": "۱ ساعت"
};
var KIND_LABEL = {
	DBR: "تقاضا · برگشت",
	RBD: "عرضه · برگشت",
	RBR: "تقاضا · ادامه",
	DBD: "عرضه · ادامه"
};
var STRENGTH = {
	strong: "قوی",
	medium: "متوسط",
	scalp: "اسکالپ"
};
function money(n) {
	if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
	if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
	if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
	return n.toFixed(0);
}
function px(n) {
	if (n >= 1e3) return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
	if (n >= 1) return n.toFixed(4);
	return n.toPrecision(4);
}
function ScannerDashboard() {
	const [data, setData] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [auto, setAuto] = (0, import_react.useState)(false);
	const [onlySignals, setOnlySignals] = (0, import_react.useState)(true);
	const [alignedOnly, setAlignedOnly] = (0, import_react.useState)(false);
	const [minRr, setMinRr] = (0, import_react.useState)(2.4);
	const [minVol, setMinVol] = (0, import_react.useState)(0);
	const [tf, setTf] = (0, import_react.useState)("all");
	const [side, setSide] = (0, import_react.useState)("all");
	const [sort, setSort] = (0, import_react.useState)("strength");
	const [picked, setPicked] = (0, import_react.useState)(null);
	const [notify, setNotify] = (0, import_react.useState)(false);
	async function run() {
		setLoading(true);
		setError(null);
		try {
			const next = await scanMarket();
			setData(next);
			setPicked((cur) => {
				if (!cur) return next.setups.find((s) => s.status === "signal") ?? next.setups[0] ?? null;
				return next.setups.find((s) => s.id === cur.id) ?? cur;
			});
		} catch (e) {
			setError(e instanceof Error ? e.message : "اسکن ناموفق بود");
		} finally {
			setLoading(false);
		}
	}
	(0, import_react.useEffect)(() => {
		run();
	}, []);
	(0, import_react.useEffect)(() => {
		if (!auto) return;
		const id = window.setInterval(() => void run(), 9e4);
		return () => window.clearInterval(id);
	}, [auto]);
	(0, import_react.useEffect)(() => {
		if (!notify || !data) return;
		if (typeof Notification === "undefined") return;
		if (Notification.permission === "granted") {
			const fresh = data.setups.filter((s) => s.status === "signal").slice(0, 3);
			if (fresh[0]) new Notification("سیگنال زون‌اسکن", { body: fresh.map((s) => `${s.base} ${s.side === "long" ? "خرید" : "فروش"} ${TF_LABEL[s.timeframe]}`).join(" · ") });
		}
	}, [data, notify]);
	const rows = (0, import_react.useMemo)(() => {
		const list = (data?.setups ?? []).filter((s) => {
			if (onlySignals && s.status !== "signal") return false;
			if (alignedOnly && !s.aligned) return false;
			if (s.rr < minRr) return false;
			if (s.quoteVolume < minVol) return false;
			if (tf !== "all" && s.timeframe !== tf) return false;
			if (side !== "all" && s.side !== side) return false;
			return true;
		});
		const strengthRank = {
			strong: 3,
			medium: 2,
			scalp: 1
		};
		const tfRank = {
			"5m": 1,
			"30m": 2,
			"1H": 3
		};
		list.sort((a, b) => {
			if (sort === "rr") return b.rr - a.rr;
			if (sort === "tf") return tfRank[a.timeframe] - tfRank[b.timeframe] || b.rr - a.rr;
			return strengthRank[b.strength] - strengthRank[a.strength] || b.rr - a.rr;
		});
		return list;
	}, [
		data,
		onlySignals,
		alignedOnly,
		minRr,
		minVol,
		tf,
		side,
		sort
	]);
	const counts = (0, import_react.useMemo)(() => {
		const all = data?.setups ?? [];
		return {
			signals: all.filter((s) => s.status === "signal").length,
			watch: all.filter((s) => s.status === "watch").length,
			strong: all.filter((s) => s.status === "signal" && s.strength === "strong").length
		};
	}, [data]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-bg text-fg",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
			className: "border-b border-border",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-end sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-xs tracking-widest text-primary",
						children: "OKX · LIVE SPOT"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 text-2xl font-semibold",
						children: "زون‌اسکن"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 max-w-xl text-sm leading-relaxed text-muted",
						children: "عرضه و تقاضا، سوئیپ نقدینگی و کندل تأیید روی ۵ دقیقه، ۳۰ دقیقه و ۱ ساعت. فقط ستاپ‌هایی که جابه‌جایی، تازگی زون، شکست ساختار و ریوارد را پاس کنند."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void run(),
							disabled: loading,
							className: "inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-bg disabled:opacity-60",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: loading ? "size-4 animate-spin" : "size-4" }), loading ? "در حال اسکن" : "اسکن دوباره"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setAuto((v) => !v),
							className: `inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm ${auto ? "border-primary bg-primary-dim text-primary" : "border-border bg-surface text-fg"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "size-4" }), auto ? "خودکار روشن" : "خودکار خاموش"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: async () => {
								if (typeof Notification === "undefined") return;
								const perm = await Notification.requestPermission();
								setNotify(perm === "granted");
							},
							className: `inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm ${notify ? "border-warn bg-warn-dim text-warn" : "border-border bg-surface text-fg"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "size-4" }), "اعلان مرورگر"]
						})
					]
				})]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto grid max-w-6xl gap-4 px-4 py-4 lg:grid-cols-[280px_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "flex flex-col gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-xl border border-border bg-surface p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-2 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "سیگنال",
								value: String(counts.signals)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "قوی",
								value: String(counts.strong)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "دیده‌بان",
								value: String(counts.watch)
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-xs leading-relaxed text-muted",
						children: data ? `${data.universe} نماد · ${new Date(data.scannedAt).toLocaleTimeString("fa-IR")} · ${data.source}` : "اولین اسکن در حال اجراست."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-xl border border-border bg-surface p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mb-3 text-sm font-medium",
							children: "فیلتر"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "mb-2 flex items-center justify-between text-sm",
							children: ["فقط ورود تأییدشده", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: onlySignals,
								onChange: (e) => setOnlySignals(e.target.checked)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "mb-3 flex items-center justify-between text-sm",
							children: ["هم‌راستا با تایم بالاتر", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: alignedOnly,
								onChange: (e) => setAlignedOnly(e.target.checked)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "mb-1 block text-xs text-muted",
							children: ["حداقل ریوارد ", minRr.toFixed(1)]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "range",
							min: 2,
							max: 5,
							step: .2,
							value: minRr,
							onChange: (e) => setMinRr(Number(e.target.value)),
							className: "mb-3 w-full accent-primary"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "mb-1 block text-xs text-muted",
							children: "حداقل حجم ۲۴س (USDT)"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: minVol,
							onChange: (e) => setMinVol(Number(e.target.value)),
							className: "mb-3 h-11 w-full rounded-lg border border-border bg-surface-2 px-2 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 0,
									children: "همه"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 5e6,
									children: "بیش از ۵ میلیون"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 2e7,
									children: "بیش از ۲۰ میلیون"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 1e8,
									children: "بیش از ۱۰۰ میلیون"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-2 flex flex-wrap gap-1",
							children: [
								"all",
								"5m",
								"30m",
								"1H"
							].map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
								active: tf === key,
								onClick: () => setTf(key),
								children: key === "all" ? "همه" : TF_LABEL[key]
							}, key))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1",
							children: [
								["all", "هر دو"],
								["long", "خرید"],
								["short", "فروش"]
							].map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
								active: side === key,
								onClick: () => setSide(key),
								children: label
							}, key))
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "min-w-0",
				children: [
					error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mb-3 rounded-xl border border-danger bg-danger-dim px-4 py-3 text-sm text-danger",
						children: error
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-3 flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm text-muted",
							children: [rows.length, " موقعیت"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-xs text-muted",
							children: ["مرتب‌سازی", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: sort,
								onChange: (e) => setSort(e.target.value),
								className: "h-9 rounded-lg border border-border bg-surface px-2 text-sm text-fg",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "strength",
										children: "قدرت"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "rr",
										children: "ریوارد"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "tf",
										children: "تایم‌فریم"
									})
								]
							})]
						})]
					}),
					!loading && data && rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted",
						children: "با این فیلتر ستاپی نمانده. «فقط ورود تأییدشده» را خاموش کنید تا زون‌های دیده‌بان را ببینید، یا حداقل ریوارد را پایین بیاورید."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "flex flex-col gap-2",
						children: [loading && !data && Array.from({ length: 4 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { className: "h-24 animate-pulse rounded-xl border border-border bg-surface" }, i)), rows.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setPicked(s),
							className: `w-full rounded-xl border px-3 py-3 text-right ${picked?.id === s.id ? "border-primary bg-surface" : "border-border bg-surface"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-base font-medium",
											children: s.base
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
											tone: s.side === "long" ? "up" : "down",
											children: s.side === "long" ? "خرید" : "فروش"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
											tone: s.status === "signal" ? "up" : "warn",
											children: s.status === "signal" ? "تأیید ورود" : "دیده‌بان"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
											tone: "neutral",
											children: STRENGTH[s.strength]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-sm text-muted",
									children: TF_LABEL[s.timeframe]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: KIND_LABEL[s.kind] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"کیفیت ",
										s.score,
										"/4"
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["R:R ", s.rr.toFixed(1)] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["حجم ", money(s.quoteVolume)] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: s.changePct >= 0 ? "text-primary" : "text-danger",
										children: [
											s.changePct >= 0 ? "+" : "",
											s.changePct.toFixed(2),
											"%"
										]
									})
								]
							})]
						}) }, s.id))]
					}),
					picked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "mt-4 rounded-xl border border-border bg-surface p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "text-lg font-semibold",
									children: [picked.base, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mr-2 text-sm font-normal text-muted",
										children: picked.symbol
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm text-muted",
									children: [
										KIND_LABEL[picked.kind],
										" · ",
										TF_LABEL[picked.timeframe],
										" · بایاس ۱س",
										" ",
										picked.bias1h === "flat" ? "خنثی" : picked.bias1h === "long" ? "صعودی" : "نزولی",
										" · بایاس ۳۰د",
										" ",
										picked.bias30 === "flat" ? "خنثی" : picked.bias30 === "long" ? "صعودی" : "نزولی"
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-5 text-primary" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
								className: "mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
										k: "ورود",
										v: px(picked.entry)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
										k: "استاپ",
										v: px(picked.stop)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
										k: "تارگت",
										v: px(picked.target)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
										k: "قیمت",
										v: px(picked.price)
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-3 font-mono text-xs text-muted",
								children: [
									"زون ",
									px(picked.zoneLow),
									" — ",
									px(picked.zoneHigh),
									picked.confirmation ? ` · تأیید ${picked.confirmation}` : " · هنوز کندل تأیید نیست",
									picked.swept ? " · سوئیپ دیده شد" : ""
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
								className: "mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										ok: picked.checks.displacement,
										label: "جابه‌جایی قوی"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										ok: picked.checks.fresh,
										label: "زون تازه"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										ok: picked.checks.bos,
										label: "شکست ساختار"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										ok: picked.checks.rr,
										label: "ریوارد کافی"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 text-xs leading-relaxed text-muted",
								children: "ست‌اند‌فورگت: ورود بعد از بسته‌شدن کندل تأیید، استاپ کمی بیرون زون، تارگت سطح بعدی یا حداقل حدود سه برابر ریسک. این ابزار آموزشی است و توصیهٔ مالی نیست."
							})
						]
					})
				]
			})]
		})]
	});
}
function Stat({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-lg bg-surface-2 px-2 py-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "font-mono text-lg",
			children: value
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-xs text-muted",
			children: label
		})]
	});
}
function Chip({ active, children, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick,
		className: `h-9 rounded-lg px-3 text-xs ${active ? "bg-primary text-bg" : "bg-surface-2 text-fg"}`,
		children
	});
}
function Badge({ children, tone }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: `rounded-md px-2 py-0.5 text-xs ${tone === "up" ? "bg-primary-dim text-primary" : tone === "down" ? "bg-danger-dim text-danger" : tone === "warn" ? "bg-warn-dim text-warn" : "bg-surface-2 text-muted"}`,
		children
	});
}
function Metric({ k, v }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-lg bg-surface-2 px-3 py-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
			className: "text-xs text-muted",
			children: k
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
			className: "font-mono text-sm",
			children: v
		})]
	});
}
function Check({ ok, label }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: `rounded-lg px-2 py-2 ${ok ? "bg-primary-dim text-primary" : "bg-surface-2 text-muted"}`,
		children: [
			ok ? "✓" : "–",
			" ",
			label
		]
	});
}
var SplitComponent = ScannerDashboard;
export { SplitComponent as component };
