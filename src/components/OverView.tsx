import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { io, Socket } from "socket.io-client";
import { Activity, RefreshCw, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { API_BASE_URL, footFall, dwellTime, overallOccupancy, demographics } from "../utils/request";
import { storeSelectedDate } from "../utils/selectedDate";

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || API_BASE_URL;

const readNumber = (value: any, keys: string[], fallback = 0): number => {
  for (const key of keys) {
    const candidate = Number(value?.[key]);
    if (value?.[key] !== undefined && value?.[key] !== null && Number.isFinite(candidate)) return candidate;
  }
  return fallback;
};

const unwrap = (value: any) => value?.data?.data ?? value?.data ?? value ?? {};
const getRows = (value: any) => {
  if (Array.isArray(value)) return value;
  const rows = value?.records || value?.data || value?.series || value?.occupancy || value?.timeline || [];
  return Array.isArray(rows) ? rows : [];
};

const percentageChange = (current: number, previous: number): number | null => {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
};

const Comparison = ({ value }: { value: number | null }) => {
  if (value === null) return <div className="metric-foot">Comparison unavailable</div>;
  if (value === 0) return <div className="metric-foot metric-comparison metric-comparison-neutral"><Minus size={15} /> No change from yesterday</div>;
  const positive = value > 0;
  const Icon = positive ? TrendingUp : TrendingDown;
  return (
    <div className={`metric-foot metric-comparison ${positive ? "metric-comparison-up" : "metric-comparison-down"}`}>
      <Icon size={15} strokeWidth={2} />
      {Math.abs(value)}% {positive ? "More" : "Less"} than yesterday
    </div>
  );
};

const Loading = ({ label = "Loading data…" }: { label?: string }) => (
  <div className="chart-loading"><span className="loader-spinner" />{label}</div>
);

const LineChart = ({ rows, valueKeys, label }: { rows: any[]; valueKeys: string[]; label: string }) => {
  if (!rows.length) return <div className="chart-empty"><Activity size={22} /><span>No {label.toLowerCase()} data available for this date.</span></div>;
  const values = rows.map((row) => readNumber(row, valueKeys));
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const width = 900;
  const height = 250;
  const points = values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : 12 + (index / (values.length - 1)) * (width - 24);
    const y = height - 20 - ((value - min) / (max - min || 1)) * (height - 45);
    return `${x},${y}`;
  }).join(" ");
  const first = rows[0];
  const last = rows[rows.length - 1];
  const getTime = (row: any, index: number) => row?.label || row?.time || row?.timestamp || `${index + 1}`;
  return (
    <div className="line-chart-wrap">
      <svg className="line-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} preserveAspectRatio="none">
        {[0, 1, 2, 3, 4].map((line) => <line key={line} x1="12" x2={width - 12} y1={18 + line * 48} y2={18 + line * 48} className="chart-grid-line" />)}
        <polygon points={`12,${height - 20} ${points} ${width - 12},${height - 20}`} className="chart-area" />
        <polyline points={points} className="chart-line" />
      </svg>
      <div className="chart-axis"><span>{getTime(first, 0)}</span><span>{getTime(rows[Math.floor(rows.length / 2)], Math.floor(rows.length / 2))}</span><span>{getTime(last, rows.length - 1)}</span></div>
      <div className="chart-axis-title">Time</div>
    </div>
  );
};

const GenderChart = ({ data }: { data: any }) => {
  const rows = getRows(data);
  if (!rows.length) return <div className="chart-empty compact">No demographic timeline data returned.</div>;
  const maleValues = rows.map((row) => readNumber(row, ["male", "maleCount", "men"]));
  const femaleValues = rows.map((row) => readNumber(row, ["female", "femaleCount", "women"]));
  if (!maleValues.some(Boolean) && !femaleValues.some(Boolean)) return <div className="chart-empty compact">No demographic timeline data returned.</div>;
  const max = Math.max(1, ...maleValues, ...femaleValues);
  const width = 760;
  const height = 205;
  const toPoints = (values: number[]) => values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : 8 + index / (values.length - 1) * (width - 16);
    const y = height - 12 - value / max * (height - 28);
    return `${x},${y}`;
  }).join(" ");
  return <div className="line-chart-wrap demographic-line-wrap">
    <svg className="line-chart demographic-line-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Male and female visitors over time" preserveAspectRatio="none">
      {[0, 1, 2, 3, 4].map((line) => <line key={line} x1="8" x2={width - 8} y1={12 + line * 43} y2={12 + line * 43} className="chart-grid-line" />)}
      <polyline points={toPoints(maleValues)} className="chart-line" />
      <polyline points={toPoints(femaleValues)} className="chart-line female-chart-line" />
    </svg>
    <div className="chart-axis"><span>{rows[0]?.label || rows[0]?.time || "Start"}</span><span>{rows[Math.floor(rows.length / 2)]?.label || rows[Math.floor(rows.length / 2)]?.time || ""}</span><span>{rows[rows.length - 1]?.label || rows[rows.length - 1]?.time || "End"}</span></div>
    <div className="chart-axis-title">Time</div>
  </div>;
};

const OverView = () => {
  const dispatch = useDispatch();
  const token = useSelector((state: any) => state.appToken.token);
  const siteId = useSelector((state: any) => state.selectedSite.siteId);
  const storedDate = useSelector((state: any) => state.selectedDate.date);
  // Redux is the single source of truth so the date survives screen switches.
  const selectedDate = useMemo<Date | null>(() => storedDate ? new Date(storedDate) : new Date(), [storedDate]);
  const [count, setCount] = useState(0);
  const [hasLiveOccupancy, setHasLiveOccupancy] = useState(false);
  const [totalFootfall, setTotalFootfall] = useState(0);
  const [avgDwellTime, setAvgDwellTime] = useState("—");
  const [footfallChange, setFootfallChange] = useState<number | null>(null);
  const [dwellChange, setDwellChange] = useState<number | null>(null);
  const [occupancyChange, setOccupancyChange] = useState<number | null>(null);
  const [yesterdayOccupancy, setYesterdayOccupancy] = useState<number | null>(null);
  const [occupancyData, setOccupancyData] = useState<any[]>([]);
  const [demographicData, setDemographicData] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const range = useMemo(() => {
    if (!selectedDate) return { fromUtc: null, toUtc: null };
    const start = new Date(selectedDate); start.setHours(0, 0, 0, 0);
    const end = new Date(selectedDate); end.setHours(23, 59, 59, 999);
    if (selectedDate.toDateString() === new Date().toDateString()) end.setTime(Date.now());
    return { fromUtc: start.getTime(), toUtc: end.getTime() };
  }, [selectedDate]);

  const previousRange = useMemo(() => {
    if (!selectedDate || range.fromUtc === null || range.toUtc === null) return { fromUtc: null, toUtc: null };
    const previousStart = new Date(selectedDate);
    previousStart.setDate(previousStart.getDate() - 1);
    previousStart.setHours(0, 0, 0, 0);
    const previousEnd = new Date(previousStart);
    const isCurrentDate = selectedDate.toDateString() === new Date().toDateString();
    if (isCurrentDate) {
      previousEnd.setTime(previousStart.getTime() + (range.toUtc - range.fromUtc));
    } else {
      previousEnd.setHours(23, 59, 59, 999);
    }
    return { fromUtc: previousStart.getTime(), toUtc: previousEnd.getTime() };
  }, [selectedDate, range]);

  useEffect(() => {
    if (!token || !siteId) return;
    setHasLiveOccupancy(false);
    const socket: Socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      auth: { token },
      extraHeaders: { Authorization: `Bearer ${token}` },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      timeout: 10000,
    });
    const onOccupancy = (payload: any) => {
      const data = unwrap(payload);
      setCount(readNumber(data, ["count", "occupancy", "liveOccupancy", "total", "value"]));
      setHasLiveOccupancy(true);
    };
    socket.on("live_occupancy", onOccupancy);
    socket.on("alert", (payload) => console.info("Crowd alert", payload));
    return () => {
      socket.off("live_occupancy", onOccupancy);
      socket.disconnect();
    };
  }, [token, siteId]);

  const loadAnalytics = useCallback(async () => {
    if (!token || !siteId || range.fromUtc === null || range.toUtc === null) return;
    setLoading(true);
    setApiError("");
    setFootfallChange(null);
    setDwellChange(null);
    setYesterdayOccupancy(null);
    try {
      const results = await Promise.allSettled([
        footFall(siteId, range.fromUtc, range.toUtc, token),
        dwellTime(siteId, range.fromUtc, range.toUtc, token),
        overallOccupancy(siteId, range.fromUtc, range.toUtc, token),
        demographics(siteId, range.fromUtc, range.toUtc, token),
      ]);
      const previousResults = await Promise.allSettled([
        footFall(siteId, previousRange.fromUtc, previousRange.toUtc, token),
        dwellTime(siteId, previousRange.fromUtc, previousRange.toUtc, token),
        overallOccupancy(siteId, previousRange.fromUtc, previousRange.toUtc, token),
      ]);
      const failures: string[] = [];
      if (results[0].status === "fulfilled") {
        const data = unwrap(results[0].value);
        const currentFootfall = readNumber(data, ["footfall", "totalFootfall", "count", "total"]);
        setTotalFootfall(currentFootfall);
        if (previousResults[0].status === "fulfilled") {
          const previousData = unwrap(previousResults[0].value);
          const previousFootfall = readNumber(previousData, ["footfall", "totalFootfall", "count", "total"]);
          setFootfallChange(percentageChange(currentFootfall, previousFootfall));
        } else setFootfallChange(null);
      } else failures.push(`Footfall: ${results[0].reason?.message || "failed"}`);
      if (results[1].status === "fulfilled") {
        const data = unwrap(results[1].value);
        const minutes = readNumber(data, ["avgDwellMinutes", "averageDwellMinutes", "avgDwellTime", "dwellTime"]);
        setAvgDwellTime(`${Math.floor(minutes)}min ${Math.round((minutes % 1) * 60)}sec`);
        if (previousResults[1].status === "fulfilled") {
          const previousData = unwrap(previousResults[1].value);
          const previousMinutes = readNumber(previousData, ["avgDwellMinutes", "averageDwellMinutes", "avgDwellTime", "dwellTime"]);
          setDwellChange(percentageChange(minutes, previousMinutes));
        } else setDwellChange(null);
      } else failures.push(`Dwell: ${results[1].reason?.message || "failed"}`);
      if (results[2].status === "fulfilled") setOccupancyData(getRows(unwrap(results[2].value)));
      else failures.push(`Occupancy: ${results[2].reason?.message || "failed"}`);
      if (results[3].status === "fulfilled") setDemographicData(unwrap(results[3].value));
      else failures.push(`Demographics: ${results[3].reason?.message || "failed"}`);

      if (previousResults[2].status === "fulfilled") {
        const previousOccupancyRows = getRows(unwrap(previousResults[2].value));
        const lastPreviousRow = previousOccupancyRows[previousOccupancyRows.length - 1];
        const previousCount = lastPreviousRow
          ? readNumber(lastPreviousRow, ["count", "occupancy", "value", "total"])
          : readNumber(unwrap(previousResults[2].value), ["count", "occupancy", "liveOccupancy", "total", "value"], NaN);
        setYesterdayOccupancy(Number.isFinite(previousCount) ? previousCount : null);
      } else setYesterdayOccupancy(null);
      if (failures.length) setApiError(failures.join(" · "));
    } finally {
      setLoading(false);
    }
  }, [token, siteId, range, previousRange]);

  useEffect(() => {
    const isCurrentDate = selectedDate?.toDateString() === new Date().toDateString();
    setOccupancyChange(isCurrentDate && hasLiveOccupancy && yesterdayOccupancy !== null ? percentageChange(count, yesterdayOccupancy) : null);
  }, [count, hasLiveOccupancy, yesterdayOccupancy, selectedDate]);

  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);

  const male = readNumber(demographicData, ["male", "maleCount", "men"]);
  const female = readNumber(demographicData, ["female", "femaleCount", "women"]);
  const totalGender = male + female;
  const malePercent = totalGender ? Math.round((male / totalGender) * 100) : 0;
  const femalePercent = totalGender ? 100 - malePercent : 0;
  const circumference = 2 * Math.PI * 68;
  const maleArc = totalGender ? circumference * male / totalGender : 0;

  return (
    <main className="dashboard-page overview-page">
      <div className="page-heading">
        <div><h2>Overview</h2></div>
        <div className="heading-actions">
          <label className="date-control"><DatePicker selected={selectedDate} onChange={(date: Date | null) => {
            dispatch(storeSelectedDate(date?.toISOString() ?? null));
          }}dateFormat="dd MMM yyyy" maxDate={new Date()} placeholderText="Today" calendarClassName="!text-xs scale-90 origin-top-left" /></label>
          <button className="icon-button" onClick={loadAnalytics} title="Refresh analytics" disabled={loading}><RefreshCw size={17} className={loading ? "spin" : ""} /></button>
        </div>
      </div>
      {loading && <div className="dashboard-loading"><span className="loader-spinner" />Loading dashboard data…</div>}
      {apiError && <div className="notice notice-error">{apiError}</div>}

      <section className="dashboard-section">
        <h3 className="section-heading">Occupancy</h3>
        <div className="metric-grid">
          <article className="metric-card"><div className="metric-top"><span>Live Occupancy</span></div><strong>{count.toLocaleString()}</strong><Comparison value={loading ? null : occupancyChange} /></article>
          <article className="metric-card"><div className="metric-top"><span>Today’s Footfall</span></div><strong>{loading ? "—" : totalFootfall.toLocaleString()}</strong><Comparison value={loading ? null : footfallChange} /></article>
          <article className="metric-card"><div className="metric-top"><span>Avg Dwell Time</span></div><strong className="metric-dwell">{loading ? "—" : avgDwellTime}</strong><Comparison value={loading ? null : dwellChange} /></article>
        </div>
      </section>

      <section className="panel occupancy-panel">
        <div className="panel-heading"><h3>Overall Occupancy</h3><span className="chart-legend"><i />Occupancy</span></div>
        {loading ? <Loading label="Loading occupancy…" /> : <LineChart rows={occupancyData} valueKeys={["count", "occupancy", "value", "total"]} label="Occupancy timeline" />}
      </section>

      <section className="dashboard-section demographics-section">
        <h3 className="section-heading">Demographics</h3>
        <div className="demographic-grid">
          <article className="panel demographic-card">
            <h4>Chart of Demographics</h4>
            {loading ? <Loading label="Loading demographics…" /> : totalGender > 0 ? (
              <>
                <div className="donut-wrap">
                  <svg viewBox="0 0 180 180" className="donut-chart" role="img" aria-label={`Male ${malePercent} percent, female ${femalePercent} percent`}>
                    <circle cx="90" cy="90" r="68" className="donut-track" />
                    <circle cx="90" cy="90" r="68" className="donut-male" strokeDasharray={`${maleArc} ${circumference - maleArc}`} />
                    <circle cx="90" cy="90" r="68" className="donut-female" strokeDasharray={`${circumference - maleArc} ${maleArc}`} strokeDashoffset={-maleArc} />
                  </svg>
                  <div className="donut-label"><span>Total Crowd</span><strong>100%</strong></div>
                </div>
                <div className="gender-legend"><span><i className="male-dot" />{malePercent}% Males</span><span><i className="female-dot" />{femalePercent}% Females</span></div>
              </>
            ) : <div className="chart-empty compact">No demographic breakdown returned.</div>}
          </article>
          <article className="panel demographic-card demographics-timeline">
            <div className="panel-heading"><h4>Demographics Analysis</h4><div className="multi-legend"><span><i className="male-dot" />Male</span><span><i className="female-dot" />Female</span></div></div>
            {loading ? <Loading label="Loading demographic trends…" /> : <GenderChart data={demographicData} />}
          </article>
        </div>
      </section>
    </main>
  );
};

export default OverView;