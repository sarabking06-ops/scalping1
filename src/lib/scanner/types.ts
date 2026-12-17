export type Timeframe = "5m" | "30m" | "1H";

export type ZoneKind = "DBR" | "RBD" | "RBR" | "DBD";

export type Side = "long" | "short";

export type Strength = "strong" | "medium" | "scalp";

export type Candle = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
};

export type Setup = {
  id: string;
  symbol: string;
  base: string;
  timeframe: Timeframe;
  kind: ZoneKind;
  side: Side;
  status: "signal" | "watch";
  score: number;
  checks: {
    displacement: boolean;
    fresh: boolean;
    bos: boolean;
    rr: boolean;
  };
  confirmation: "pin" | "tail" | "doji" | "engulf" | null;
  swept: boolean;
  entry: number;
  stop: number;
  target: number;
  rr: number;
  zoneLow: number;
  zoneHigh: number;
  price: number;
  quoteVolume: number;
  changePct: number;
  bias1h: Side | "flat";
  bias30: Side | "flat";
  strength: Strength;
  aligned: boolean;
};

export type ScanPayload = {
  scannedAt: number;
  universe: number;
  source: string;
  setups: Setup[];
  note?: string;
};
