import React, { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Ban,
  CalendarCheck,
  CheckCircle2,
  Edit3,
  Eye,
  Globe,
  Plus,
  RotateCcw,
  Search,
  Undo2,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  useDialog,
} from "../../components/ui/index.js";
import {
  CATEGORY_STYLES,
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  STATUS_STYLES,
  eventActions,
  formatDisplayDate,
  formatTime12,
  useEventsStore,
} from "../../data/eventCalendarStore.js";

const PAGE_SIZE = 6;

export default function EventsListPage({
  onAddEvent,
  onViewEvent,
  onEditEvent,
  onToast,
}) {
  const events = useEventsStore();
  const { confirm } = useDialog();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("date"); // date | name | id | status
  const [sortDir, setSortDir] = useState("asc"); // asc | desc
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = events.filter((ev) => {
      if (categoryFilter && ev.category !== categoryFilter) return false;
      if (statusFilter && ev.status !== statusFilter) return false;
      if (fromDate && ev.date < fromDate) return false;
      if (toDate && ev.date > toDate) return false;
      if (q) {
        const hay = `${ev.id} ${ev.name} ${ev.venue}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const av = String(a[sortBy] || "");
      const bv = String(b[sortBy] || "");
      const cmp = av.localeCompare(bv);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [events, search, categoryFilter, statusFilter, fromDate, toDate, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function toggleSort(col) {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setCategoryFilter("");
    setStatusFilter("");
    setFromDate("");
    setToDate("");
    setSortBy("date");
    setSortDir("asc");
    setPage(1);
  }

  async function handlePublishToggle(ev) {
    if (ev.status === "Published") {
      eventActions.unpublishEvent(ev.id);
      onToast?.(`"${ev.name}" unpublished (moved to Draft).`);
    } else {
      eventActions.publishEvent(ev.id);
      onToast?.(`"${ev.name}" published to School Calendar.`);
    }
  }

  async function handleMarkCompleted(ev) {
    const ok = await confirm({
      title: "Mark Event as Completed",
      message: `Mark "${ev.name}" as Completed?`,
      confirmLabel: "Mark Completed",
    });
    if (!ok) return;
    eventActions.markCompleted(ev.id);
    onToast?.(`"${ev.name}" marked as Completed.`);
  }

  async function handleCancel(ev) {
    const ok = await confirm({
      title: "Cancel Event",
      message: `Are you sure you want to cancel "${ev.name}"? The event will remain in the list with a Cancelled badge.`,
      confirmLabel: "Cancel Event",
      tone: "danger",
    });
    if (!ok) return;
    eventActions.cancelEvent(ev.id, "Cancelled by Admin");
    onToast?.(`"${ev.name}" cancelled. History preserved.`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#F0FDF4", color: "#16A34A", border: "1px solid #BBF7D0", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <CalendarCheck size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Events
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Create, edit, publish, complete, or cancel school events from one place.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAddEvent?.("")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "9px 16px",
            borderRadius: 9,
            border: 0,
            background: "#16A34A",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          <Plus size={16} /> Add Event
        </button>
      </div>

      {/* Filters Row */}
      <section className="ps-card" style={{ padding: 14 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: "1 1 220px", maxWidth: 290 }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search event name or ID..."
              style={{ paddingLeft: 34 }}
            />
          </div>

          <Select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            style={{ width: 170 }}
          >
            <option value="">All Categories</option>
            {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>

          <Select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            style={{ width: 145 }}
          >
            <option value="">All Statuses</option>
            {EVENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>

          <Input
            type="date"
            aria-label="From Date"
            value={fromDate}
            onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
            style={{ width: 150 }}
          />
          <Input
            type="date"
            aria-label="To Date"
            value={toDate}
            onChange={(e) => { setToDate(e.target.value); setPage(1); }}
            style={{ width: 150 }}
          />

          <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={clearFilters}>
            Clear Filters
          </Button>
        </div>
      </section>

      {/* Events Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 1080 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                <SortHeader label="EVENT ID" col="id" onSort={toggleSort} />
                <SortHeader label="EVENT NAME" col="name" onSort={toggleSort} />
                <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>CATEGORY</th>
                <SortHeader label="EVENT DATE" col="date" onSort={toggleSort} />
                <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>START</th>
                <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>END</th>
                <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>VENUE</th>
                <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>AUDIENCE</th>
                <SortHeader label="STATUS" col="status" onSort={toggleSort} />
                <th style={{ textAlign: "right", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ padding: 32, textAlign: "center", color: "var(--text-muted)" }}>
                    No events found matching your filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((ev) => {
                  const cat = CATEGORY_STYLES[ev.category] || { color: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE", text: "#1D4ED8" };
                  const statusStyle = STATUS_STYLES[ev.status] || STATUS_STYLES.Draft;
                  const canEdit = ev.status === "Draft" || ev.status === "Published";
                  return (
                    <tr key={ev.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "12px", whiteSpace: "nowrap", fontWeight: 700, color: "var(--text-secondary)", fontSize: 12.5 }}>
                        {ev.id}
                      </td>
                      <td style={{ padding: "12px", minWidth: 190 }}>
                        <strong style={{ color: "var(--heading)" }}>{ev.name}</strong>
                      </td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, padding: "3px 9px", borderRadius: 999, background: cat.bg, color: cat.text, border: `1px solid ${cat.border}` }}>
                          {cat.short || ev.category}
                        </span>
                      </td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>{formatDisplayDate(ev.date)}</td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>{formatTime12(ev.startTime)}</td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>{formatTime12(ev.endTime)}</td>
                      <td style={{ padding: "12px", maxWidth: 180 }}>{ev.venue}</td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>{ev.targetAudience}</td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                        <StatusBadge tone={statusStyle.tone}>{ev.status}</StatusBadge>
                      </td>
                      <td style={{ padding: "12px", textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", gap: 5, alignItems: "center" }}>
                          <ActionBtn title="View Event" bg="#EFF6FF" color="#1D4ED8" onClick={() => onViewEvent?.(ev.id)}>
                            <Eye size={14} /> View
                          </ActionBtn>

                          {canEdit && (
                            <ActionBtn title="Edit Event" bg="#F5F3FF" color="#6D28D9" onClick={() => onEditEvent?.(ev.id)}>
                              <Edit3 size={14} /> Edit
                            </ActionBtn>
                          )}

                          {ev.status === "Draft" && (
                            <ActionBtn title="Publish Event" bg="#F0FDF4" color="#15803D" onClick={() => handlePublishToggle(ev)}>
                              <Globe size={14} /> Publish
                            </ActionBtn>
                          )}

                          {ev.status === "Published" && (
                            <>
                              <ActionBtn title="Unpublish Event" bg="#FFF7ED" color="#C2410C" onClick={() => handlePublishToggle(ev)}>
                                <Undo2 size={14} /> Unpublish
                              </ActionBtn>
                              <ActionBtn title="Mark Completed" bg="#F0F9FF" color="#0369A1" onClick={() => handleMarkCompleted(ev)}>
                                <CheckCircle2 size={14} /> Done
                              </ActionBtn>
                            </>
                          )}

                          {ev.status !== "Cancelled" && ev.status !== "Completed" && (
                            <ActionBtn title="Cancel Event" bg="#FEF2F2" color="#B91C1C" onClick={() => handleCancel(ev)}>
                              <Ban size={14} /> Cancel
                            </ActionBtn>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 13 }}>
          <span style={{ color: "var(--text-secondary)" }}>
            Showing <strong>{filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}</strong>–
            <strong>{Math.min(safePage * PAGE_SIZE, filtered.length)}</strong> of <strong>{filtered.length}</strong> event(s)
          </span>
          <div style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
            <Button size="sm" variant="secondary" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Previous
            </Button>
            <span style={{ padding: "0 8px", fontWeight: 600, color: "var(--heading)" }}>
              Page {safePage} / {totalPages}
            </span>
            <Button size="sm" variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
              Next
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

function SortHeader({ label, col, onSort }) {
  return (
    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)", whiteSpace: "nowrap" }}>
      <button
        type="button"
        onClick={() => onSort(col)}
        style={{
          border: 0,
          background: "transparent",
          padding: 0,
          font: "inherit",
          fontWeight: 700,
          color: "inherit",
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        {label}
        <ArrowUpDown size={12} style={{ opacity: 0.6 }} />
      </button>
    </th>
  );
}

function ActionBtn({ title, bg, color, onClick, children }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "5px 9px",
        borderRadius: 7,
        border: `1px solid ${color}30`,
        background: bg,
        color,
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}
