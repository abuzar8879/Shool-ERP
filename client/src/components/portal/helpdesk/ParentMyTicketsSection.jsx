import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  Check,
  CheckCircle2,
  CircleHelp,
  Eye,
  Paperclip,
  Printer,
  RotateCcw,
  Search,
  Send,
  TicketCheck,
  UserRound,
} from "lucide-react";
import { Button, Input, Pagination, Select } from "../../ui/index.js";
import { openStudentPrintReport } from "../../../utils/studentPrintUtil.js";
import {
  HELPDESK_CATEGORIES,
  HELPDESK_PRIORITIES,
  HELPDESK_STATUSES,
  addStudentTicketReply,
  formatPhase3Date,
  formatPhase3DateTime,
  getStudentHelpdeskTickets,
  getVisibleResponsesForStudent,
  resolvePhase3Student,
  subscribeStudentPhase3,
} from "../../../data/studentPhase3DemoStore.js";

const statusColor = {
  Open: "#2563EB",
  Assigned: "#7C3AED",
  "In Progress": "#D97706",
  "Waiting for Response": "#0891B2",
  Escalated: "#C2410C",
  Resolved: "#16A34A",
  Closed: "#64748B",
};
const priorityColor = { Low: "#64748B", Medium: "#2563EB", High: "#D97706", Critical: "#DC2626" };

function Badge({ label, color }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 9px", borderRadius: 999, fontSize: 11, fontWeight: 700, color, background: `${color}14`, border: `1px solid ${color}35`, whiteSpace: "nowrap" }}>
      {label}
    </span>
  );
}

export default function ParentMyTicketsSection({
  selectedApp = null,
  studentSession = null,
  onNavigateTab,
  onToast,
}) {
  const student = useMemo(
    () => resolvePhase3Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [tickets, setTickets] = useState(getStudentHelpdeskTickets);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("latest");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(6);
  const [selectedId, setSelectedId] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyFiles, setReplyFiles] = useState([]);
  const fileRef = useRef(null);

  useEffect(() => subscribeStudentPhase3(() => setTickets(getStudentHelpdeskTickets())), []);

  const counts = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter((t) => t.status === "Open").length,
    progress: tickets.filter((t) => ["Assigned", "In Progress", "Waiting for Response", "Escalated"].includes(t.status)).length,
    resolved: tickets.filter((t) => t.status === "Resolved").length,
    closed: tickets.filter((t) => t.status === "Closed").length,
  }), [tickets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = tickets.filter((t) => {
      if (statusFilter === "PROGRESS_GROUP") {
        if (!["Assigned", "In Progress", "Waiting for Response", "Escalated"].includes(t.status)) return false;
      } else if (statusFilter !== "ALL" && t.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== "ALL" && t.category !== categoryFilter) return false;
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;
      if (q && !`${t.number} ${t.subject} ${t.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...rows].sort((a, b) =>
      sortBy === "oldest"
        ? String(a.createdDate).localeCompare(String(b.createdDate))
        : String(b.lastUpdated || b.createdDate).localeCompare(String(a.lastUpdated || a.createdDate))
    );
  }, [tickets, search, statusFilter, categoryFilter, priorityFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const selected = tickets.find((t) => t.id === selectedId) || null;

  function handleReplyFiles(e) {
    const list = [...(e.target.files || [])].map((f) => ({ name: f.name, size: `${(f.size / 1024).toFixed(1)} KB` }));
    setReplyFiles((prev) => [...prev, ...list]);
    e.target.value = "";
  }

  function handleSendReply(e) {
    e.preventDefault();
    if (!selected || (!replyText.trim() && replyFiles.length === 0)) return;
    addStudentTicketReply(selected.id, replyText, student.studentName, replyFiles);
    setReplyText("");
    setReplyFiles([]);
    onToast?.("Demo reply added to ticket conversation.");
  }

  // Ticket Details View
  if (selected) {
    const publicResponses = getVisibleResponsesForStudent(selected);
    const isClosed = selected.status === "Closed";
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
              Helpdesk & Grievance / My Tickets / <strong style={{ color: "#17365d" }}>{selected.number}</strong>
            </div>
            <h1 style={{ margin: 0, fontSize: 23, fontWeight: 750, color: "var(--heading)" }}>{selected.subject}</h1>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button
              variant="secondary"
              icon={<Printer size={14} />}
              onClick={() => openStudentPrintReport({
                title: `Helpdesk Ticket Summary (${selected.number})`,
                subtitle: selected.subject,
                student: { ...student },
                details: [
                  ["Ticket Number", selected.number],
                  ["Category", selected.category],
                  ["Priority", selected.priority],
                  ["Current Status", selected.status],
                  ["Department", selected.department],
                  ["Assigned Staff", selected.assignedTo || "Unassigned"],
                  ["Created Date", formatPhase3Date(selected.createdDate)],
                  ["Last Updated", formatPhase3DateTime(selected.lastUpdated)],
                ],
                columns: ["Date", "Event", "Details"],
                rows: (selected.timeline || []).map((ev) => [formatPhase3Date(ev.date), ev.title, ev.detail]),
              })}
            >
              Print Ticket
            </Button>
            <Button variant="secondary" icon={<ArrowLeft size={14} />} onClick={() => setSelectedId("")}>
              Back to My Tickets
            </Button>
          </div>
        </div>

        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <Badge label={selected.status} color={statusColor[selected.status] || "#2563EB"} />
            <Badge label={`${selected.priority} Priority`} color={priorityColor[selected.priority] || "#2563EB"} />
            <Badge label={selected.category} color="#475569" />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 11 }}>
            {[
              ["Ticket Number", selected.number],
              ["Assigned Department", selected.department || "—"],
              ["Assigned Staff", selected.assignedTo || "Unassigned"],
              ["Created Date", formatPhase3Date(selected.createdDate)],
              ["Last Updated", formatPhase3DateTime(selected.lastUpdated)],
            ].map(([label, val]) => (
              <div key={label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: "10px 12px" }}>
                <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{label}</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: "#17365d", marginTop: 2 }}>{val}</div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: "1px solid #edf2f7", paddingTop: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 4 }}>Description</div>
            <p style={{ margin: 0, fontSize: 13.5, color: "#334155", lineHeight: 1.6 }}>{selected.description}</p>
          </div>

          {selected.attachments?.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Attachments:</span>
              {selected.attachments.map((att, i) => (
                <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, padding: "4px 9px", borderRadius: 8, background: "#f1f5f9", color: "#17365d", fontWeight: 600 }}>
                  <Paperclip size={12} /> {att.name} ({att.size})
                </span>
              ))}
            </div>
          )}
        </section>

        {/* Conversation Section (Internal notes strictly excluded!) */}
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 16, color: "#17365d" }}>Conversation & Responses</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {publicResponses.length === 0 ? (
              <div style={{ padding: 18, textAlign: "center", background: "#f8fafc", borderRadius: 10, fontSize: 13, color: "#64748b" }}>
                No responses yet. You can add a follow-up reply below.
              </div>
            ) : (
              publicResponses.map((r) => {
                const isStudent = r.senderRole === "Student";
                return (
                  <article
                    key={r.id}
                    style={{
                      alignSelf: isStudent ? "flex-end" : "flex-start",
                      width: "min(100%, 640px)",
                      padding: "11px 14px",
                      borderRadius: 12,
                      background: isStudent ? "#eff6ff" : "#f8fafc",
                      border: `1px solid ${isStudent ? "#bfdbfe" : "#e2e8f0"}`,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 5 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700, color: "#17365d" }}>
                        <UserRound size={13} /> {r.sender}
                        <span style={{ fontSize: 10.5, fontWeight: 600, padding: "1px 6px", borderRadius: 99, background: isStudent ? "#dbeafe" : "#e2e8f0", color: isStudent ? "#1d4ed8" : "#475569" }}>
                          {r.senderRole}
                        </span>
                      </span>
                      <span style={{ fontSize: 11, color: "#64748b" }}>{formatPhase3DateTime(r.date)}</span>
                    </div>
                    <div style={{ fontSize: 13.5, color: "#334155", lineHeight: 1.5 }}>{r.message}</div>
                    {r.attachments?.length > 0 && (
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                        {r.attachments.map((att, idx) => (
                          <span key={idx} style={{ fontSize: 11, color: "#1d4ed8", background: "#fff", border: "1px solid #bfdbfe", padding: "2px 7px", borderRadius: 6 }}>
                            <Paperclip size={10} /> {att.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>

          {!isClosed ? (
            <form onSubmit={handleSendReply} style={{ borderTop: "1px solid #edf2f7", paddingTop: 12, display: "flex", flexDirection: "column", gap: 9 }}>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a demo reply..."
                style={{ width: "100%", minHeight: 74, border: "1px solid #cbd5e1", borderRadius: 9, padding: "9px 12px", font: "inherit", fontSize: 13, resize: "vertical" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <Button type="button" size="sm" variant="secondary" icon={<Paperclip size={12} />} onClick={() => fileRef.current?.click()}>
                    Attach File
                  </Button>
                  <input ref={fileRef} type="file" multiple hidden onChange={handleReplyFiles} />
                  {replyFiles.map((f, i) => (
                    <span key={i} style={{ fontSize: 11.5, color: "#475569" }}>{f.name}</span>
                  ))}
                </div>
                <Button type="submit" variant="primary" icon={<Send size={13} />} disabled={!replyText.trim() && replyFiles.length === 0}>
                  Send Reply
                </Button>
              </div>
            </form>
          ) : (
            <div style={{ fontSize: 12.5, color: "#64748b", paddingTop: 8 }}>This ticket is closed. Raise a new ticket if you need further help.</div>
          )}
        </section>

        {/* Activity Timeline */}
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 16, color: "#17365d" }}>Activity Timeline</h2>
          <div style={{ borderLeft: "2px solid #dbeafe", marginLeft: 8, paddingLeft: 18, display: "grid", gap: 13 }}>
            {(selected.timeline || []).map((ev, i) => (
              <div key={i} style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: -24, top: 4, width: 10, height: 10, borderRadius: "50%", background: "#2563eb", border: "2px solid #fff", outline: "1px solid #2563eb" }} />
                <div style={{ fontSize: 13, fontWeight: 700, color: "#17365d" }}>{ev.title}</div>
                <div style={{ fontSize: 12, color: "#64748b" }}>{formatPhase3Date(ev.date)} · {ev.detail}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Helpdesk & Grievance / <strong style={{ color: "#17365d" }}>My Tickets</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>My Tickets</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>Track status, responses, and resolution updates for your helpdesk tickets.</p>
          </div>
          <Button variant="primary" onClick={() => onNavigateTab?.("helpdesk-raise-ticket")}>+ Raise Ticket</Button>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 11 }}>
        {[
          { key: "ALL", label: "Total Tickets", value: counts.total, color: "#1d4ed8", bg: "#eff6ff", Icon: TicketCheck },
          { key: "Open", label: "Open Tickets", value: counts.open, color: "#2563eb", bg: "#eff6ff", Icon: CircleHelp },
          { key: "PROGRESS_GROUP", label: "In Progress", value: counts.progress, color: "#d97706", bg: "#fffbeb", Icon: Activity },
          { key: "Resolved", label: "Resolved", value: counts.resolved, color: "#16a34a", bg: "#f0fdf4", Icon: CheckCircle2 },
          { key: "Closed", label: "Closed", value: counts.closed, color: "#64748b", bg: "#f1f5f9", Icon: Check },
        ].map(({ key, label, value, color, bg, Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => { setStatusFilter(key); setPage(1); }}
            style={{ background: "#fff", border: `1px solid ${statusFilter === key ? color : "var(--border)"}`, borderRadius: 12, padding: "13px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left" }}
          >
            <div>
              <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 600 }}>{label}</div>
              <div style={{ fontSize: 22, fontWeight: 750, color: "#17365d" }}>{value}</div>
            </div>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: bg, color, display: "grid", placeItems: "center" }}>
              <Icon size={17} />
            </div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Ticket number or subject..." style={{ paddingLeft: 32 }} />
        </div>
        <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="ALL">All Statuses</option>
          {HELPDESK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}>
          <option value="ALL">All Categories</option>
          {HELPDESK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}>
          <option value="ALL">All Priorities</option>
          {HELPDESK_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </Select>
        <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="latest">Newest Updated</option>
          <option value="oldest">Oldest First</option>
        </Select>
        <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setStatusFilter("ALL"); setCategoryFilter("ALL"); setPriorityFilter("ALL"); setSortBy("latest"); setPage(1); }}>
          Reset
        </Button>
      </div>

      {/* Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
        <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 820, borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                {["Ticket Number", "Subject", "Category", "Priority", "Created Date", "Current Status", "Last Updated", "Action"].map((h) => (
                  <th key={h} style={{ padding: "11px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paged.map((t) => (
                <tr key={t.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "11px 12px", fontWeight: 700, color: "#1d4ed8", whiteSpace: "nowrap" }}>{t.number}</td>
                  <td style={{ padding: "11px 12px", fontWeight: 650, color: "#17365d" }}>{t.subject}</td>
                  <td style={{ padding: "11px 12px", color: "#475569" }}>{t.category}</td>
                  <td style={{ padding: "11px 12px" }}><Badge label={t.priority} color={priorityColor[t.priority] || "#2563EB"} /></td>
                  <td style={{ padding: "11px 12px", color: "#64748b", whiteSpace: "nowrap" }}>{formatPhase3Date(t.createdDate)}</td>
                  <td style={{ padding: "11px 12px" }}><Badge label={t.status} color={statusColor[t.status] || "#2563EB"} /></td>
                  <td style={{ padding: "11px 12px", color: "#64748b", whiteSpace: "nowrap" }}>{formatPhase3DateTime(t.lastUpdated)}</td>
                  <td style={{ padding: "11px 12px" }}>
                    <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setSelectedId(t.id)}>View Details</Button>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && (
                <tr><td colSpan={8} style={{ padding: 30, textAlign: "center", color: "#64748b" }}>No tickets match your filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > pageSize && (
          <div style={{ marginTop: 12 }}>
            <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </section>
    </div>
  );
}
