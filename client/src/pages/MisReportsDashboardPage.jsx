import { useMemo, useState } from "react";
import {
  Activity, ArrowLeft, ArrowRight, BarChart3, Bus, CalendarDays, CheckCircle2,
  ClipboardList, GraduationCap, RefreshCw, Search, Sparkles, Users, Wallet,
  WalletCards, XCircle,
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const REPORTS = [
  ["Student Strength Reports", "2,450 Students", "Enrollment by class, section and student group.", Users],
  ["Admission Analysis", "680 Applications", "Application volume and admission outcomes.", ClipboardList],
  ["Attendance Analysis", "92.5% Attendance", "Attendance patterns across the school year.", CalendarDays],
  ["Fee Collection Analysis", "₹45.8L Collected", "Illustrative fee collection overview.", WalletCards],
  ["Fee Outstanding Reports", "₹8.2L Outstanding", "Illustrative outstanding fee summary.", Wallet],
  ["Examination Analysis", "85.4% Pass Percentage", "Assessment outcomes and pass rates.", CheckCircle2],
  ["Student Performance Reports", "245 Distinctions", "Student achievement and performance trends.", GraduationCap],
  ["Teacher Performance Reports", "85% Average Performance", "Illustrative teaching performance indicators.", Activity],
  ["Staff Attendance Reports", "96% Attendance", "Staff attendance summary and patterns.", CalendarDays],
  ["Transport Reports", "18 Vehicles", "Transport fleet and route overview.", Bus],
  ["Inventory Reports", "1,250 Items", "Illustrative inventory and asset summary.", ClipboardList],
  ["Classwise Comparison", "24 Classes", "Compare key indicators across classes.", BarChart3],
  ["Yearwise Comparison", "5 Academic Years", "Compare institutional indicators by year.", BarChart3],
  ["Custom Report Builder", "14 Available Reports", "Choose from the demo report catalogue.", Sparkles],
];
const REPORT_ROUTE = {
  "Student Strength Reports": "student-strength", "Admission Analysis": "admission-analysis", "Attendance Analysis": "attendance-analysis",
  "Fee Collection Analysis": "fee-collection", "Fee Outstanding Reports": "fee-outstanding", "Examination Analysis": "examination-analysis",
  "Student Performance Reports": "student-performance", "Teacher Performance Reports": "teacher-performance", "Staff Attendance Reports": "staff-attendance",
  "Transport Reports": "transport", "Inventory Reports": "inventory", "Classwise Comparison": "classwise", "Yearwise Comparison": "yearwise", "Custom Report Builder": "custom-builder",
};

const YEAR_DATA = {
  "2024-2025": { students: "2,180", admissions: "590", attendance: "91.8%", collected: "₹39.6L", outstanding: "₹7.5L", pass: "83.2%", distinctions: "208", teacher: "83%", staff: "95%", vehicles: "16", items: "1,080", classes: "22", years: "5" },
  "2025-2026": { students: "2,320", admissions: "635", attendance: "92.1%", collected: "₹42.4L", outstanding: "₹7.9L", pass: "84.7%", distinctions: "227", teacher: "84%", staff: "95.5%", vehicles: "17", items: "1,175", classes: "23", years: "5" },
  "2026-2027": { students: "2,450", admissions: "680", attendance: "92.5%", collected: "₹45.8L", outstanding: "₹8.2L", pass: "85.4%", distinctions: "245", teacher: "85%", staff: "96%", vehicles: "18", items: "1,250", classes: "24", years: "5" },
};

const CHART_COLORS = ["#2563EB", "#7C3AED", "#0F766E", "#D97706", "#DB2777"];
const chartTooltip = { borderRadius: 10, border: "1px solid #DCE5EF", boxShadow: "0 8px 25px #14213d12" };
const moneyInLakhs = (value) => `₹${value}L`;

function Panel({ title, children, className = "" }) {
  return <section className={`mis-panel ${className}`}><h2>{title}</h2>{children}</section>;
}

function StatCard({ title, value, note, icon: Icon, color, tint }) {
  return <article className="mis-stat"><span className="mis-stat-icon" style={{ color, background: tint }}><Icon size={19} /></span><div className="mis-stat-copy"><span>{title}</span><strong>{value}</strong><small>{note}</small></div></article>;
}

export default function MisReportsDashboardPage({ onOpenReport }) {
  const [academicYear, setAcademicYear] = useState("2026-2027");
  const [search, setSearch] = useState("");
  const [activeReport, setActiveReport] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);
  const values = YEAR_DATA[academicYear];
  const reports = useMemo(() => REPORTS.filter(([name, metric, description]) => `${name} ${metric} ${description}`.toLowerCase().includes(search.toLowerCase())), [search]);
  const summary = [
    ["Total Students", values.students, "Illustrative enrolled strength", Users, "#2563EB", "#EFF6FF"],
    ["Total Admissions", values.admissions, "Illustrative applications", ClipboardList, "#7C3AED", "#F5F3FF"],
    ["Attendance", values.attendance, "Illustrative attendance rate", CalendarDays, "#0F766E", "#F0FDFA"],
    ["Fee Collection", values.collected, "Illustrative amount collected", WalletCards, "#D97706", "#FFFBEB"],
    ["Outstanding Fees", values.outstanding, "Illustrative balance", Wallet, "#DB2777", "#FDF2F8"],
  ];
  const strength = [
    { name: "Nursery", boys: 90, girls: 84 }, { name: "Primary", boys: 420, girls: 395 },
    { name: "Middle", boys: 380, girls: 355 }, { name: "Secondary", boys: 360, girls: 330 },
  ];
  const admissions = [
    { month: "Jul", count: 52 }, { month: "Aug", count: 68 }, { month: "Sep", count: 74 },
    { month: "Oct", count: 83 }, { month: "Nov", count: 101 }, { month: "Dec", count: 88 },
  ];
  const collections = [
    { month: "Jul", amount: 4.2 }, { month: "Aug", amount: 5.1 }, { month: "Sep", amount: 6.3 },
    { month: "Oct", amount: 7.8 }, { month: "Nov", amount: 8.4 }, { month: "Dec", amount: 7.1 },
  ];
  const attendance = [{ name: "Present", value: 92.5 }, { name: "Absent", value: 7.5 }];
  const activity = [
    ["Student Strength Reports", "30 Dec 2026, 10:15 AM", "Demo Admin", "Ready"],
    ["Attendance Analysis", "29 Dec 2026, 04:40 PM", "Demo Admin", "Ready"],
    ["Fee Collection Analysis", "28 Dec 2026, 11:20 AM", "Demo Admin", "Ready"],
  ];
  const selected = REPORTS.find(([name]) => name === activeReport);
  const SelectedIcon = selected?.[3];
  const openReport = (name) => onOpenReport ? onOpenReport(REPORT_ROUTE[name]) : setActiveReport(name);

  return <div className="mis-dashboard">
    <style>{`
      .mis-dashboard{--mis-ink:#17324f;--mis-muted:#64748b;--mis-line:#e2e8f0;color:var(--mis-ink);font-family:inherit}
      .mis-dashboard *{box-sizing:border-box}.mis-heading{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:18px}
      .mis-heading h1{font-size:28px;line-height:1.15;margin:0 0 6px;font-weight:800;letter-spacing:-.02em}.mis-heading p{color:var(--mis-muted);margin:0;font-size:14px}
      .mis-controls{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap}.mis-field{display:grid;gap:6px;font-size:12px;font-weight:700;color:#475569}.mis-field select,.mis-search{height:40px;border:1px solid #cbd5e1;border-radius:9px;background:white;padding:0 12px;color:#17324f;font:inherit;min-width:160px}
      .mis-search-wrap{position:relative}.mis-search-wrap svg{position:absolute;left:11px;top:12px;color:#64748b}.mis-search{padding-left:34px;min-width:230px}.mis-button{height:40px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;color:#17324f;padding:0 13px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font:600 13px inherit;cursor:pointer}.mis-button:hover,.mis-report:hover{border-color:#93c5fd;box-shadow:0 7px 18px #18395b12;transform:translateY(-1px)}
      .mis-stat-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin:18px 0 24px}.mis-stat{background:#fff;border:1px solid var(--mis-line);border-radius:13px;padding:16px;display:flex;align-items:flex-start;gap:12px;box-shadow:0 3px 12px #16325208;min-height:108px}.mis-stat-icon{width:40px;height:40px;border-radius:11px;display:grid;place-items:center;flex:none}.mis-stat-copy{min-width:0;display:grid;gap:3px}.mis-stat-copy span{font-size:12px;font-weight:650;color:#64748b}.mis-stat-copy strong{font-size:23px;line-height:1.2;color:#163252}.mis-stat-copy small{font-size:11px;color:#94a3b8}
      .mis-section-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:22px 0 12px}.mis-section-heading h2{font-size:17px;margin:0}.mis-demo-tag{font-size:11px;color:#64748b;background:#f1f5f9;padding:5px 9px;border-radius:99px}
      .mis-report-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.mis-report{background:white;border:1px solid var(--mis-line);border-radius:13px;padding:15px;min-height:176px;display:flex;flex-direction:column;box-shadow:0 3px 12px #16325208;transition:.18s}.mis-report-head{display:flex;align-items:center;gap:10px}.mis-report-icon{width:35px;height:35px;border-radius:10px;background:#eff6ff;color:#2563eb;display:grid;place-items:center}.mis-report h3{margin:0;font-size:14px;line-height:1.35}.mis-report strong{font-size:19px;margin:13px 0 5px;color:#17324f}.mis-report p{font-size:12px;line-height:1.45;color:#64748b;margin:0 0 12px}.mis-report button{margin-top:auto;align-self:flex-start;border:0;background:transparent;color:#2563eb;font-weight:700;font-size:12px;padding:0;display:flex;align-items:center;gap:4px;cursor:pointer}
      .mis-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:12px}.mis-panel{background:white;border:1px solid var(--mis-line);border-radius:13px;padding:16px;box-shadow:0 3px 12px #16325208;min-width:0}.mis-panel h2{font-size:15px;margin:0 0 13px;color:#17324f}.mis-chart{height:260px}.mis-activity{width:100%;border-collapse:collapse;font-size:13px}.mis-activity th{text-align:left;background:#f1f5f9;color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:.03em;padding:10px}.mis-activity td{padding:11px 10px;border-bottom:1px solid #edf1f5}.mis-ready{color:#15803d;background:#f0fdf4;border-radius:99px;padding:4px 8px;font-size:11px;font-weight:700}
      .mis-placeholder{background:white;border:1px solid var(--mis-line);border-radius:14px;padding:28px;box-shadow:0 5px 20px #1632520a}.mis-placeholder h2{margin:8px 0}.mis-placeholder p{color:#64748b}.mis-empty{background:#f8fafc;color:#64748b;border-radius:10px;padding:20px;text-align:center}
      @media(max-width:1100px){.mis-stat-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.mis-report-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
      @media(max-width:760px){.mis-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.mis-report-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.mis-charts{grid-template-columns:1fr}.mis-heading h1{font-size:24px}}
      @media(max-width:480px){.mis-stat-grid,.mis-report-grid{grid-template-columns:1fr}.mis-controls,.mis-field,.mis-field select,.mis-search-wrap,.mis-search{width:100%;min-width:0}.mis-button{flex:1}.mis-panel{padding:13px}.mis-chart{height:230px}}
    `}</style>
    {selected ? <div className="mis-placeholder"><button className="mis-button" onClick={() => setActiveReport("")}><ArrowLeft size={15} /> Back to MIS Dashboard</button><div style={{ marginTop: 18, color: "#2563eb" }}>{SelectedIcon && <SelectedIcon size={28} />}</div><h2>{selected[0]}</h2><p>Report UI – Coming in Next Phase</p><span className="mis-demo-tag">Demo only · No ERP records connected</span></div> : <>
      <header className="mis-heading"><div><h1>MIS Reports &amp; Analytics</h1><p>View institutional performance, student statistics, financial summaries and operational reports.</p></div><div className="mis-controls"><label className="mis-field">Academic Year<select value={academicYear} onChange={(event) => setAcademicYear(event.target.value)}>{Object.keys(YEAR_DATA).map((year) => <option key={year}>{year}</option>)}</select></label><label className="mis-field">Search Reports<span className="mis-search-wrap"><Search size={15} /><input className="mis-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search report names" /></span></label><button className="mis-button" onClick={() => { setSearch(""); setRefreshCount((count) => count + 1); }}><RefreshCw size={15} /> Refresh UI</button></div></header>
      <div className="mis-stat-grid">{summary.map(([title, value, note, icon, color, tint]) => <StatCard key={title} title={title} value={value} note={note} icon={icon} color={color} tint={tint} />)}</div>
      <div className="mis-section-heading"><h2>Available Reports</h2><span className="mis-demo-tag">Illustrative demo values · {academicYear}{refreshCount ? ` · Refreshed ${refreshCount}×` : ""}</span></div>
      {reports.length ? <div className="mis-report-grid">{reports.map(([name, metric, description, Icon]) => <article className="mis-report" key={name}><div className="mis-report-head"><span className="mis-report-icon"><Icon size={17} /></span><h3>{name}</h3></div><strong>{metric}</strong><p>{description}</p><button onClick={() => openReport(name)}>View Report <ArrowRight size={14} /></button></article>)}</div> : <div className="mis-empty">No reports match “{search}”.</div>}
      <div className="mis-section-heading"><h2>Dashboard Overview</h2><span className="mis-demo-tag">Hardcoded demo charts</span></div>
      <div className="mis-charts">
        <Panel title="Student Strength Overview"><div className="mis-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={strength} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}><CartesianGrid stroke="#e7edf4" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip contentStyle={chartTooltip} /><Legend /><Bar dataKey="boys" name="Boys" fill="#2563EB" radius={[4, 4, 0, 0]} /><Bar dataKey="girls" name="Girls" fill="#A78BFA" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></Panel>
        <Panel title="Monthly Admission Trend"><div className="mis-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={admissions} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}><CartesianGrid stroke="#e7edf4" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip contentStyle={chartTooltip} /><Line type="monotone" dataKey="count" name="Applications" stroke="#7C3AED" strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer></div></Panel>
        <Panel title="Monthly Fee Collection Trend"><div className="mis-chart"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={collections} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}><CartesianGrid stroke="#e7edf4" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis tickFormatter={moneyInLakhs} tick={{ fontSize: 10 }} /><Tooltip formatter={(value) => [moneyInLakhs(value), "Collected"]} contentStyle={chartTooltip} /><Bar dataKey="amount" name="Collected" fill="#2563EB" radius={[5, 5, 0, 0]} /></ComposedChart></ResponsiveContainer></div></Panel>
        <Panel title="Attendance Overview"><div className="mis-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={attendance} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={3} label={({ name, value }) => `${name} ${value}%`}>{attendance.map((row, index) => <Cell key={row.name} fill={CHART_COLORS[index]} />)}</Pie><Tooltip formatter={(value) => `${value}%`} contentStyle={chartTooltip} /><Legend verticalAlign="bottom" height={30} /></PieChart></ResponsiveContainer></div></Panel>
      </div>
      <div className="mis-section-heading"><h2>Recent Report Activity</h2><span className="mis-demo-tag">Sample activity only</span></div>
      <Panel title="Recent activity"><div style={{ overflowX: "auto" }}><table className="mis-activity"><thead><tr>{["Report Name", "Generated Date", "Generated By", "Status", "Action"].map((item) => <th key={item}>{item}</th>)}</tr></thead><tbody>{activity.map(([name, date, by, status]) => <tr key={name}><td>{name}</td><td>{date}</td><td>{by}</td><td><span className="mis-ready">{status}</span></td><td><button className="mis-button" onClick={() => openReport(name)}>View</button></td></tr>)}</tbody></table></div></Panel>
    </>}
  </div>;
}
