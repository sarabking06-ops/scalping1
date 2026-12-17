import { useEffect, useMemo, useState } from "react";
import { Activity, Bell, RefreshCw, ShieldCheck } from "lucide-react";
import { scanMarket } from "@/lib/scanner/scan";
import type { ScanPayload, Setup, Strength, Timeframe } from "@/lib/scanner/types";

const TF_LABEL: Record<Timeframe, string> = { "5m": "۵ دقیقه", "30m": "۳۰ دقیقه", "1H": "۱ ساعت" };
const KIND_LABEL = { DBR: "تقاضا · برگشت", RBD: "عرضه · برگشت", RBR: "تقاضا · ادامه", DBD: "عرضه · ادامه" };
const STRENGTH: Record<Strength, string> = { strong: "قوی", medium: "متوسط", scalp: "اسکالپ" };

function money(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
  return n.toFixed(0);
}

function px(n: number) {
  if (n >= 1000) return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (n >= 1) return n.toFixed(4);
  return n.toPrecision(4);
}

export function ScannerDashboard() {
  const [data, setData] = useState<ScanPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [auto, setAuto] = useState(false);
  const [onlySignals, setOnlySignals] = useState(true);
  const [alignedOnly, setAlignedOnly] = useState(false);
  const [minRr, setMinRr] = useState(2.4);
  const [minVol, setMinVol] = useState(0);
  const [tf, setTf] = useState<Timeframe | "all">("all");
  const [side, setSide] = useState<"all" | "long" | "short">("all");
  const [sort, setSort] = useState<"strength" | "rr" | "tf">("strength");
  const [picked, setPicked] = useState<Setup | null>(null);
  const [notify, setNotify] = useState(false);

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

  useEffect(() => {
    void run();
  }, []);

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => void run(), 90_000);
    return () => window.clearInterval(id);
  }, [auto]);

  useEffect(() => {
    if (!notify || !data) return;
    if (typeof Notification === "undefined") return;
    if (Notification.permission === "granted") {
      const fresh = data.setups.filter((s) => s.status === "signal").slice(0, 3);
      if (fresh[0]) {
        new Notification("سیگنال زون‌اسکن", {
          body: fresh.map((s) => `${s.base} ${s.side === "long" ? "خرید" : "فروش"} ${TF_LABEL[s.timeframe]}`).join(" · "),
        });
      }
    }
  }, [data, notify]);

  const rows = useMemo(() => {
    const list = (data?.setups ?? []).filter((s) => {
      if (onlySignals && s.status !== "signal") return false;
      if (alignedOnly && !s.aligned) return false;
      if (s.rr < minRr) return false;
      if (s.quoteVolume < minVol) return false;
      if (tf !== "all" && s.timeframe !== tf) return false;
      if (side !== "all" && s.side !== side) return false;
      return true;
    });
    const strengthRank = { strong: 3, medium: 2, scalp: 1 };
    const tfRank = { "5m": 1, "30m": 2, "1H": 3 };
    list.sort((a, b) => {
      if (sort === "rr") return b.rr - a.rr;
      if (sort === "tf") return tfRank[a.timeframe] - tfRank[b.timeframe] || b.rr - a.rr;
      return strengthRank[b.strength] - strengthRank[a.strength] || b.rr - a.rr;
    });
    return list;
  }, [data, onlySignals, alignedOnly, minRr, minVol, tf, side, sort]);

  const counts = useMemo(() => {
    const all = data?.setups ?? [];
    return {
      signals: all.filter((s) => s.status === "signal").length,
      watch: all.filter((s) => s.status === "watch").length,
      strong: all.filter((s) => s.status === "signal" && s.strength === "strong").length,
    };
  }, [data]);

  return (
    <div className="min-h-screen bg-bg text-fg">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs tracking-widest text-primary">OKX · LIVE SPOT</p>
            <h1 className="mt-1 text-2xl font-semibold">زون‌اسکن</h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
              عرضه و تقاضا، سوئیپ نقدینگی و کندل تأیید روی ۵ دقیقه، ۳۰ دقیقه و ۱ ساعت. فقط ستاپ‌هایی که جابه‌جایی، تازگی زون، شکست ساختار و ریوارد را پاس کنند.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={loading}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-bg disabled:opacity-60"
            >
              <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} />
              {loading ? "در حال اسکن" : "اسکن دوباره"}
            </button>
            <button
              type="button"
              onClick={() => setAuto((v) => !v)}
              className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm ${auto ? "border-primary bg-primary-dim text-primary" : "border-border bg-surface text-fg"}`}
            >
              <Activity className="size-4" />
              {auto ? "خودکار روشن" : "خودکار خاموش"}
            </button>
            <button
              type="button"
              onClick={async () => {
                if (typeof Notification === "undefined") return;
                const perm = await Notification.requestPermission();
                setNotify(perm === "granted");
              }}
              className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm ${notify ? "border-warn bg-warn-dim text-warn" : "border-border bg-surface text-fg"}`}
            >
              <Bell className="size-4" />
              اعلان مرورگر
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-4 lg:grid-cols-[280px_1fr]">
        <aside className="flex flex-col gap-3">
          <section className="rounded-xl border border-border bg-surface p-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <Stat label="سیگنال" value={String(counts.signals)} />
              <Stat label="قوی" value={String(counts.strong)} />
              <Stat label="دیده‌بان" value={String(counts.watch)} />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              {data
                ? `${data.universe} نماد · ${new Date(data.scannedAt).toLocaleTimeString("fa-IR")} · ${data.source}`
                : "اولین اسکن در حال اجراست."}
            </p>
          </section>

          <section className="rounded-xl border border-border bg-surface p-4">
            <h2 className="mb-3 text-sm font-medium">فیلتر</h2>
            <label className="mb-2 flex items-center justify-between text-sm">
              فقط ورود تأییدشده
              <input type="checkbox" checked={onlySignals} onChange={(e) => setOnlySignals(e.target.checked)} />
            </label>
            <label className="mb-3 flex items-center justify-between text-sm">
              هم‌راستا با تایم بالاتر
              <input type="checkbox" checked={alignedOnly} onChange={(e) => setAlignedOnly(e.target.checked)} />
            </label>
            <label className="mb-1 block text-xs text-muted">حداقل ریوارد {minRr.toFixed(1)}</label>
            <input
              type="range"
              min={2}
              max={5}
              step={0.2}
              value={minRr}
              onChange={(e) => setMinRr(Number(e.target.value))}
              className="mb-3 w-full accent-primary"
            />
            <label className="mb-1 block text-xs text-muted">حداقل حجم ۲۴س (USDT)</label>
            <select
              value={minVol}
              onChange={(e) => setMinVol(Number(e.target.value))}
              className="mb-3 h-11 w-full rounded-lg border border-border bg-surface-2 px-2 text-sm"
            >
              <option value={0}>همه</option>
              <option value={5_000_000}>بیش از ۵ میلیون</option>
              <option value={20_000_000}>بیش از ۲۰ میلیون</option>
              <option value={100_000_000}>بیش از ۱۰۰ میلیون</option>
            </select>
            <div className="mb-2 flex flex-wrap gap-1">
              {(["all", "5m", "30m", "1H"] as const).map((key) => (
                <Chip key={key} active={tf === key} onClick={() => setTf(key)}>
                  {key === "all" ? "همه" : TF_LABEL[key]}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ["all", "هر دو"],
                  ["long", "خرید"],
                  ["short", "فروش"],
                ] as const
              ).map(([key, label]) => (
                <Chip key={key} active={side === key} onClick={() => setSide(key)}>
                  {label}
                </Chip>
              ))}
            </div>
          </section>
        </aside>

        <section className="min-w-0">
          {error && (
            <p className="mb-3 rounded-xl border border-danger bg-danger-dim px-4 py-3 text-sm text-danger">{error}</p>
          )}
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm text-muted">{rows.length} موقعیت</p>
            <label className="flex items-center gap-2 text-xs text-muted">
              مرتب‌سازی
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="h-9 rounded-lg border border-border bg-surface px-2 text-sm text-fg"
              >
                <option value="strength">قدرت</option>
                <option value="rr">ریوارد</option>
                <option value="tf">تایم‌فریم</option>
              </select>
            </label>
          </div>

          {!loading && data && rows.length === 0 && (
            <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted">
              با این فیلتر ستاپی نمانده. «فقط ورود تأییدشده» را خاموش کنید تا زون‌های دیده‌بان را ببینید، یا حداقل ریوارد را پایین بیاورید.
            </div>
          )}

          <ul className="flex flex-col gap-2">
            {loading && !data &&
              Array.from({ length: 4 }).map((_, i) => (
                <li key={i} className="h-24 animate-pulse rounded-xl border border-border bg-surface" />
              ))}
            {rows.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setPicked(s)}
                  className={`w-full rounded-xl border px-3 py-3 text-right ${picked?.id === s.id ? "border-primary bg-surface" : "border-border bg-surface"}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-medium">{s.base}</span>
                      <Badge tone={s.side === "long" ? "up" : "down"}>{s.side === "long" ? "خرید" : "فروش"}</Badge>
                      <Badge tone={s.status === "signal" ? "up" : "warn"}>
                        {s.status === "signal" ? "تأیید ورود" : "دیده‌بان"}
                      </Badge>
                      <Badge tone="neutral">{STRENGTH[s.strength]}</Badge>
                    </div>
                    <span className="font-mono text-sm text-muted">{TF_LABEL[s.timeframe]}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted">
                    <span>{KIND_LABEL[s.kind]}</span>
                    <span>کیفیت {s.score}/4</span>
                    <span>R:R {s.rr.toFixed(1)}</span>
                    <span>حجم {money(s.quoteVolume)}</span>
                    <span className={s.changePct >= 0 ? "text-primary" : "text-danger"}>
                      {s.changePct >= 0 ? "+" : ""}
                      {s.changePct.toFixed(2)}%
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>

          {picked && (
            <article className="mt-4 rounded-xl border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    {picked.base}
                    <span className="mr-2 text-sm font-normal text-muted">{picked.symbol}</span>
                  </h2>
                  <p className="text-sm text-muted">
                    {KIND_LABEL[picked.kind]} · {TF_LABEL[picked.timeframe]} · بایاس ۱س{" "}
                    {picked.bias1h === "flat" ? "خنثی" : picked.bias1h === "long" ? "صعودی" : "نزولی"} · بایاس ۳۰د{" "}
                    {picked.bias30 === "flat" ? "خنثی" : picked.bias30 === "long" ? "صعودی" : "نزولی"}
                  </p>
                </div>
                <ShieldCheck className="size-5 text-primary" />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Metric k="ورود" v={px(picked.entry)} />
                <Metric k="استاپ" v={px(picked.stop)} />
                <Metric k="تارگت" v={px(picked.target)} />
                <Metric k="قیمت" v={px(picked.price)} />
              </dl>
              <p className="mt-3 font-mono text-xs text-muted">
                زون {px(picked.zoneLow)} — {px(picked.zoneHigh)}
                {picked.confirmation ? ` · تأیید ${picked.confirmation}` : " · هنوز کندل تأیید نیست"}
                {picked.swept ? " · سوئیپ دیده شد" : ""}
              </p>
              <ul className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <Check ok={picked.checks.displacement} label="جابه‌جایی قوی" />
                <Check ok={picked.checks.fresh} label="زون تازه" />
                <Check ok={picked.checks.bos} label="شکست ساختار" />
                <Check ok={picked.checks.rr} label="ریوارد کافی" />
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                ست‌اند‌فورگت: ورود بعد از بسته‌شدن کندل تأیید، استاپ کمی بیرون زون، تارگت سطح بعدی یا حداقل حدود سه برابر ریسک. این ابزار آموزشی است و توصیهٔ مالی نیست.
              </p>
            </article>
          )}
        </section>
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-2 px-2 py-2">
      <div className="font-mono text-lg">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}

function Chip({ active, children, onClick }: { active: boolean; children: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-9 rounded-lg px-3 text-xs ${active ? "bg-primary text-bg" : "bg-surface-2 text-fg"}`}
    >
      {children}
    </button>
  );
}

function Badge({ children, tone }: { children: string; tone: "up" | "down" | "warn" | "neutral" }) {
  const cls =
    tone === "up"
      ? "bg-primary-dim text-primary"
      : tone === "down"
        ? "bg-danger-dim text-danger"
        : tone === "warn"
          ? "bg-warn-dim text-warn"
          : "bg-surface-2 text-muted";
  return <span className={`rounded-md px-2 py-0.5 text-xs ${cls}`}>{children}</span>;
}

function Metric({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-lg bg-surface-2 px-3 py-2">
      <dt className="text-xs text-muted">{k}</dt>
      <dd className="font-mono text-sm">{v}</dd>
    </div>
  );
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className={`rounded-lg px-2 py-2 ${ok ? "bg-primary-dim text-primary" : "bg-surface-2 text-muted"}`}>
      {ok ? "✓" : "–"} {label}
    </li>
  );
}
