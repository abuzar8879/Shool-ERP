import React from "react";
import {
  ArrowLeft,
  Ban,
  BellRing,
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
  Globe,
  GraduationCap,
  Images,
  Info,
  MapPin,
  Phone,
  Undo2,
  UserRound,
  Users,
} from "lucide-react";
import { Button, StatusBadge, useDialog } from "../../components/ui/index.js";
import {
  CATEGORY_STYLES,
  STATUS_STYLES,
  eventActions,
  formatDisplayDate,
  formatTime12,
  useEventsStore,
} from "../../data/eventCalendarStore.js";
import {
  REG_STATUS_STYLES,
  useEventGalleryStore,
  useEventNotificationsStore,
  useEventRegistrationsStore,
} from "../../data/eventPhase2Store.js";

/**
 * Single common Event Details view used from Event Dashboard,
 * School Calendar, and Events Management list.
 */
export default function EventDetailsPage({
  eventId,
  backLabel = "Back to Events",
  onBack,
  onEdit,
  onToast,
  onOpenRegistration,
  onOpenNotifications,
  onOpenGallery,
}) {
  const events = useEventsStore();
  const registrations = useEventRegistrationsStore();
  const notifications = useEventNotificationsStore();
  const albums = useEventGalleryStore();
  const { confirm } = useDialog();
  const event = events.find((e) => e.id === eventId) || null;
  const eventRegs = registrations.filter((r) => r.eventId === eventId);
  const eventNtfs = notifications.filter((n) => n.eventId === eventId);
  const eventAlbums = albums.filter((a) => a.eventId === eventId);
  const regCounts = {
    total: eventRegs.length,
    confirmed: eventRegs.filter((r) => r.status === "Confirmed").length,
    attended: eventRegs.filter((r) => r.status === "Attended").length,
    absent: eventRegs.filter((r) => r.status === "Absent").length,
    students: eventRegs.filter((r) => (r.personType || "Student") === "Student").length,
    staff: eventRegs.filter((r) => r.personType === "Staff").length,
  };

  if (!event) {
    return (
      <section className="ps-card" style={{ padding: 40, textAlign: "center" }}>
        <CalendarDays size={36} style={{ color: "var(--text-muted)", marginBottom: 10 }} />
        <h2 style={{ margin: "0 0 6px", fontSize: 19, color: "var(--heading)" }}>Event not found</h2>
        <p style={{ margin: "0 0 18px", color: "var(--text-secondary)", fontSize: 14 }}>
          The selected event could not be located.
        </p>
        <Button variant="primary" icon={<ArrowLeft size={15} />} onClick={onBack}>
          {backLabel}
        </Button>
      </section>
    );
  }

  const catStyle = CATEGORY_STYLES[event.category] || {
    color: "#2563EB",
    bg: "#EFF6FF",
    border: "#BFDBFE",
    text: "#1D4ED8",
  };
  const statusStyle = STATUS_STYLES[event.status] || STATUS_STYLES.Draft;

  async function handlePublishToggle() {
    if (event.status === "Published") {
      eventActions.unpublishEvent(event.id);
      onToast?.(`"${event.name}" moved back to Draft.`);
    } else {
      eventActions.publishEvent(event.id);
      onToast?.(`"${event.name}" published and now visible on School Calendar.`);
    }
  }

  async function handleComplete() {
    const ok = await confirm({
      title: "Mark Event as Completed",
      message: `Mark "${event.name}" as Completed?`,
      confirmLabel: "Mark Completed",
    });
    if (!ok) return;
    eventActions.markCompleted(event.id);
    onToast?.(`"${event.name}" marked as Completed.`);
  }

  async function handleCancel() {
    const ok = await confirm({
      title: "Cancel Event",
      message: `Are you sure you want to cancel "${event.name}"? The event will stay in history with a Cancelled badge.`,
      confirmLabel: "Cancel Event",
      tone: "danger",
    });
    if (!ok) return;
    eventActions.cancelEvent(event.id, "Cancelled by Admin");
    onToast?.(`"${event.name}" has been cancelled. History preserved.`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Top Action Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={onBack}>
          {backLabel}
        </Button>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(event.status === "Draft" || event.status === "Published") && (
            <button
              type="button"
              onClick={() => onEdit?.(event)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 9,
                border: 0,
                background: "#2563EB",
                color: "#fff",
                fontWeight: 600,
                fontSize: 13.5,
                cursor: "pointer",
              }}
            >
              <Edit3 size={15} /> Edit Event
            </button>
          )}

          {event.status === "Draft" && (
            <button
              type="button"
              onClick={handlePublishToggle}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 9,
                border: 0,
                background: "#16A34A",
                color: "#fff",
                fontWeight: 600,
                fontSize: 13.5,
                cursor: "pointer",
              }}
            >
              <Globe size={15} /> Publish Event
            </button>
          )}

          {event.status === "Published" && (
            <>
              <button
                type="button"
                onClick={handlePublishToggle}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 9,
                  border: 0,
                  background: "#EA580C",
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: 13.5,
                  cursor: "pointer",
                }}
              >
                <Undo2 size={15} /> Unpublish
              </button>
              <button
                type="button"
                onClick={handleComplete}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 9,
                  border: 0,
                  background: "#7C3AED",
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: 13.5,
                  cursor: "pointer",
                }}
              >
                <CheckCircle2 size={15} /> Mark Completed
              </button>
            </>
          )}

          {event.status !== "Cancelled" && event.status !== "Completed" && (
            <button
              type="button"
              onClick={handleCancel}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 9,
                border: 0,
                background: "#DC2626",
                color: "#fff",
                fontWeight: 600,
                fontSize: 13.5,
                cursor: "pointer",
              }}
            >
              <Ban size={15} /> Cancel Event
            </button>
          )}
        </div>
      </div>

      {/* Hero Banner Card */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {event.bannerUrl ? (
          <div style={{ position: "relative", maxHeight: 240, overflow: "hidden", background: catStyle.bg }}>
            <img
              src={event.bannerUrl}
              alt={event.name}
              style={{ width: "100%", height: 220, objectFit: "cover", display: "block" }}
            />
          </div>
        ) : (
          <div
            style={{
              background: `linear-gradient(135deg, ${catStyle.color}, #1E293B)`,
              padding: "28px 24px",
              color: "#ffffff",
            }}
          >
            <div style={{ fontSize: 12.5, opacity: 0.85, fontWeight: 600 }}>{event.id}</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{event.category}</div>
          </div>
        )}

        <div style={{ padding: "20px 22px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "var(--surface-secondary)",
                    border: "1px solid var(--border)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {event.id}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: catStyle.bg,
                    border: `1px solid ${catStyle.border}`,
                    color: catStyle.text,
                  }}
                >
                  {event.category}
                </span>
                <StatusBadge tone={statusStyle.tone}>{event.status}</StatusBadge>
              </div>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em", color: "var(--heading)" }}>
                {event.name}
              </h1>
            </div>
          </div>

          {event.status === "Cancelled" && (
            <div
              role="alert"
              style={{
                marginTop: 14,
                padding: "11px 14px",
                borderRadius: 10,
                background: "#FEF2F2",
                border: "1px solid #FECACA",
                color: "#991B1B",
                fontSize: 13.5,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Ban size={17} />
              <span>
                <strong>Event Cancelled.</strong>{" "}
                {event.cancelReason || "Kept in history for audit and reference."}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Details Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 16 }}>
        <section className="ps-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
            Schedule &amp; Venue
          </h2>
          <DetailRow Icon={CalendarDays} color="#2563EB" label="Event Date" value={formatDisplayDate(event.date)} />
          <DetailRow Icon={Clock} color="#7C3AED" label="Time" value={`${formatTime12(event.startTime)} – ${formatTime12(event.endTime)}`} />
          <DetailRow Icon={MapPin} color="#EA580C" label="Venue" value={event.venue} />
          <DetailRow Icon={Users} color="#0D9488" label="Target Audience" value={event.targetAudience} />
          {(event.academicYearName || event.className) && (
            <DetailRow
              Icon={GraduationCap}
              color="#16A34A"
              label="Academic Year / Class"
              value={[event.academicYearName, event.className].filter(Boolean).join(" · ") || "—"}
            />
          )}
        </section>

        <section className="ps-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
            Coordinator &amp; Contact
          </h2>
          <DetailRow Icon={UserRound} color="#2563EB" label="Event Coordinator" value={event.coordinator || "Not assigned"} />
          <DetailRow Icon={Phone} color="#16A34A" label="Contact Details" value={event.contactDetails || "—"} />
          <div style={{ padding: 13, borderRadius: 10, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 5 }}>
              <Info size={14} /> Instructions / Remarks
            </div>
            <div style={{ fontSize: 14, color: "var(--heading)", lineHeight: 1.55 }}>
              {event.instructions || "No additional instructions provided."}
            </div>
          </div>
        </section>
      </div>

      {/* Description */}
      <section className="ps-card" style={{ padding: 20 }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
          Event Description
        </h2>
        <p style={{ margin: 0, fontSize: 14.5, color: "var(--text-primary)", lineHeight: 1.65 }}>
          {event.description}
        </p>
      </section>

      {/* Registration Summary (shown only when registration is required) */}
      <section className="ps-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)", display: "inline-flex", alignItems: "center", gap: 7 }}>
            <Users size={18} style={{ color: "#4338CA" }} /> Registrations &amp; Participation
          </h2>
          {event.registrationRequired && onOpenRegistration && (
            <Button size="sm" variant="primary" onClick={() => onOpenRegistration(event.id)}>
              Manage Registrations
            </Button>
          )}
        </div>

        {!event.registrationRequired ? (
          <div style={{ padding: "13px 15px", borderRadius: 10, background: "var(--surface-secondary)", border: "1px solid var(--border)", color: "var(--text-secondary)", fontSize: 14, display: "flex", alignItems: "center", gap: 9 }}>
            <Info size={17} style={{ color: "#2563EB", flexShrink: 0 }} />
            <span>Registration is not required for this event.</span>
          </div>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: 10 }}>
              {[
                { label: "Total Registered", value: regCounts.total, color: "#2563EB" },
                { label: "Confirmed", value: regCounts.confirmed, color: "#4338CA" },
                { label: "Attended", value: regCounts.attended, color: "#16A34A" },
                { label: "Absent", value: regCounts.absent, color: "#D97706" },
                { label: "Students", value: regCounts.students, color: "#0284C7" },
                { label: "Staff", value: regCounts.staff, color: "#7C3AED" },
              ].map((s) => (
                <div key={s.label} style={{ padding: "11px 13px", borderRadius: 9, background: "var(--surface-secondary)", borderTop: `3px solid ${s.color}` }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>{s.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "var(--heading)", marginTop: 2 }}>{s.value}</div>
                </div>
              ))}
            </div>

            {eventRegs.length === 0 ? (
              <div style={{ fontSize: 13.5, color: "var(--text-muted)", padding: "8px 0" }}>
                No participants registered for this event yet.
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 620 }}>
                  <thead>
                    <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                      <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 11.5 }}>PERSON</th>
                      <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 11.5 }}>TYPE</th>
                      <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 11.5 }}>CLASS / DEPT</th>
                      <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 11.5 }}>PARTICIPATION</th>
                      <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 11.5 }}>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {eventRegs.map((r) => {
                      const pType = r.personType || "Student";
                      const idCode = pType === "Staff" ? r.employeeId || r.identifier : r.admissionNo || r.identifier;
                      const groupLabel = pType === "Staff" ? r.department || "—" : `${r.className || "—"}${r.section ? ` · ${r.section}` : ""}`;
                      return (
                        <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "9px 10px" }}><strong>{r.personName || r.studentName}</strong> <span style={{ color: "var(--text-muted)", fontSize: 12 }}>({idCode})</span></td>
                          <td style={{ padding: "9px 10px" }}><StatusBadge tone={pType === "Staff" ? "purple" : "blue"}>{pType}</StatusBadge></td>
                          <td style={{ padding: "9px 10px" }}>{groupLabel}</td>
                          <td style={{ padding: "9px 10px" }}>{r.participationType}</td>
                          <td style={{ padding: "9px 10px" }}><StatusBadge tone={REG_STATUS_STYLES[r.status]?.tone || "blue"}>{r.status}</StatusBadge></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {/* Phase 2: Related Notifications & Photo Albums */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
        <section className="ps-card" style={{ padding: 18, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: "#FFF7ED", color: "#EA580C", display: "grid", placeItems: "center" }}>
              <BellRing size={20} />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--heading)" }}>Related Notifications</div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{eventNtfs.length} notification record(s)</div>
            </div>
          </div>
          {onOpenNotifications && (
            <Button size="sm" variant="soft" onClick={() => onOpenNotifications(event.id)}>
              View Notifications
            </Button>
          )}
        </section>

        <section className="ps-card" style={{ padding: 18, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: "#F5F3FF", color: "#7C3AED", display: "grid", placeItems: "center" }}>
              <Images size={20} />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--heading)" }}>Event Photo Albums</div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                {eventAlbums.length} album(s) · {eventAlbums.reduce((sum, a) => sum + a.photos.length, 0)} photo(s)
              </div>
            </div>
          </div>
          {onOpenGallery && (
            <Button size="sm" variant="soft" onClick={() => onOpenGallery(event.id)}>
              View Gallery
            </Button>
          )}
        </section>
      </div>
    </div>
  );
}

function DetailRow({ Icon, color, label, value }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          background: `${color}15`,
          color,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
        }}
      >
        <Icon size={17} />
      </div>
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>{label}</div>
        <div style={{ fontSize: 14.5, fontWeight: 600, color: "var(--heading)", marginTop: 1 }}>{value}</div>
      </div>
    </div>
  );
}
