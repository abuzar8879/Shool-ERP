import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Edit3,
  Eye,
  Images,
  Info,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  Textarea,
  ToastNotification,
  useDialog,
} from "../../components/ui/index.js";
import { formatDisplayDate, useEventsStore } from "../../data/eventCalendarStore.js";
import {
  CONSENT_STYLES,
  PHOTO_CONSENT_OPTIONS,
  galleryActions,
  useEventGalleryStore,
} from "../../data/eventPhase2Store.js";

function readFilesAsPreviews(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
  return Promise.all(
    files.map(
      (file) =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              name: file.name.replace(/\.[^.]+$/, ""),
              url: String(reader.result || ""),
              consentStatus: "Consent Pending",
            });
          reader.readAsDataURL(file);
        })
    )
  );
}

export default function EventPhotoGalleryPage({ initialAlbumId = "", initialEventFilter = "" }) {
  const events = useEventsStore();
  const albums = useEventGalleryStore();
  const { confirm } = useDialog();

  const [mode, setMode] = useState(initialAlbumId ? "album" : "list"); // list | create | album | edit-album
  const [activeAlbumId, setActiveAlbumId] = useState(initialAlbumId);
  const [eventFilter, setEventFilter] = useState(initialEventFilter);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [toast, setToast] = useState("");

  // Create/Edit Album form state
  const [formEventId, setFormEventId] = useState(initialEventFilter || "");
  const [albumName, setAlbumName] = useState("");
  const [albumDesc, setAlbumDesc] = useState("");
  const [pendingPhotos, setPendingPhotos] = useState([]);
  const [formError, setFormError] = useState("");

  const eventById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const activeAlbum = albums.find((a) => a.id === activeAlbumId) || null;

  const visibleAlbums = useMemo(
    () => albums.filter((a) => !eventFilter || a.eventId === eventFilter),
    [albums, eventFilter]
  );

  function openCreateAlbum() {
    setFormEventId(eventFilter || "");
    setAlbumName("");
    setAlbumDesc("");
    setPendingPhotos([]);
    setFormError("");
    setMode("create");
  }

  function openEditAlbum(album) {
    setActiveAlbumId(album.id);
    setAlbumName(album.name);
    setAlbumDesc(album.description || "");
    setFormError("");
    setMode("edit-album");
  }

  async function handleSelectMultipleFiles(e, targetAlbumId = "") {
    const previews = await readFilesAsPreviews(e.target.files);
    e.target.value = "";
    if (previews.length === 0) return;
    if (targetAlbumId) {
      galleryActions.addPhotos(targetAlbumId, previews);
      setToast(`${previews.length} photo(s) added locally (Demo Only).`);
    } else {
      setPendingPhotos((prev) => [...prev, ...previews]);
    }
  }

  function handleSaveNewAlbum(e) {
    e.preventDefault();
    setFormError("");
    if (!formEventId) {
      setFormError("Please select an Event.");
      return;
    }
    if (!albumName.trim()) {
      setFormError("Album Name is required.");
      return;
    }
    const res = galleryActions.createAlbum({
      eventId: formEventId,
      name: albumName,
      description: albumDesc,
      photos: pendingPhotos,
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setActiveAlbumId(res.record.id);
    setMode("album");
    setToast(`Album "${res.record.name}" created with ${res.record.photos.length} photo(s).`);
  }

  function handleSaveAlbumEdit(e) {
    e.preventDefault();
    if (!albumName.trim()) {
      setFormError("Album Name is required.");
      return;
    }
    galleryActions.updateAlbum(activeAlbumId, { name: albumName, description: albumDesc });
    setMode("album");
    setToast("Album details updated.");
  }

  async function handleRemovePhoto(albumId, photo) {
    const ok = await confirm({
      title: "Remove Photo",
      message: `Remove "${photo.name}" from this album?`,
      confirmLabel: "Remove Photo",
      tone: "danger",
    });
    if (!ok) return;
    galleryActions.removePhoto(albumId, photo.id);
    setToast(`Removed "${photo.name}".`);
  }

  async function handleDeleteAlbum(album) {
    const ok = await confirm({
      title: "Delete Album",
      message: `Delete album "${album.name}" and its ${album.photos.length} demo photo(s)?`,
      confirmLabel: "Delete Album",
      tone: "danger",
    });
    if (!ok) return;
    galleryActions.deleteAlbum(album.id);
    setActiveAlbumId("");
    setMode("list");
    setToast(`Album "${album.name}" deleted.`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#F5F3FF", color: "#7C3AED", border: "1px solid #DDD6FE", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <Images size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Event Photo Gallery
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Organize event albums with local image previews and photo consent tracking.
            </p>
          </div>
        </div>

        {mode === "list" ? (
          <button
            type="button"
            onClick={openCreateAlbum}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 9, border: 0, background: "#16A34A", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
          >
            <Plus size={16} /> Create Album
          </button>
        ) : (
          <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={() => setMode(mode === "edit-album" ? "album" : "list")}>
            {mode === "edit-album" ? "Back to Album" : "Back to Gallery"}
          </Button>
        )}
      </div>

      {/* Consent Notice */}
      <div role="note" style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 10, background: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E", fontSize: 13.5 }}>
        <Info size={18} style={{ flexShrink: 0 }} />
        <span>
          <strong>Photo Consent &amp; Demo Notice:</strong> Images remain in local browser memory only (not uploaded or sent to parents). Consent is never assumed automatically — verify each photo status below.
        </span>
      </div>

      {/* GALLERY LIST */}
      {mode === "list" && (
        <>
          <section className="ps-card" style={{ padding: 14, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <Select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} style={{ width: 240 }}>
              <option value="">All Events</option>
              {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
            </Select>
            {eventFilter && (
              <Button size="sm" variant="secondary" onClick={() => setEventFilter("")}>Clear Filter</Button>
            )}
          </section>

          {visibleAlbums.length === 0 ? (
            <section className="ps-card" style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>
              No albums found. Click <strong>Create Album</strong> to add one.
            </section>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 16 }}>
              {visibleAlbums.map((alb) => {
                const ev = eventById.get(alb.eventId);
                const cover = alb.photos[0]?.url;
                return (
                  <article key={alb.id} className="ps-card" style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                    <div style={{ height: 175, background: "#EEF2F7", position: "relative", overflow: "hidden" }}>
                      {cover ? (
                        <img src={cover} alt={alb.name} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                      ) : (
                        <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", color: "var(--text-muted)" }}>
                          <Images size={38} />
                        </div>
                      )}
                      <span style={{ position: "absolute", right: 10, bottom: 10, background: "rgba(15,23,42,0.78)", color: "#fff", fontSize: 12, fontWeight: 700, padding: "4px 10px", borderRadius: 999 }}>
                        {alb.photos.length} Photo{alb.photos.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div style={{ padding: 15, display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                      <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: "var(--heading)" }}>{alb.name}</h3>
                      <div style={{ fontSize: 12.5, color: "var(--text-secondary)", fontWeight: 600 }}>{ev?.name || alb.eventId}</div>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "var(--text-muted)" }}>
                        <CalendarDays size={13} /> {ev ? formatDisplayDate(ev.date) : formatDisplayDate(alb.createdAt)}
                      </div>
                      <div style={{ marginTop: "auto", paddingTop: 10 }}>
                        <Button size="sm" variant="primary" icon={<Eye size={14} />} onClick={() => { setActiveAlbumId(alb.id); setMode("album"); }}>
                          View Album
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* CREATE ALBUM */}
      {mode === "create" && (
        <section className="ps-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>Create Event Album</h2>
          {formError && (
            <div role="alert" style={{ padding: "10px 12px", marginBottom: 14, borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 13.5 }}>
              {formError}
            </div>
          )}
          <form onSubmit={handleSaveNewAlbum} style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
              <FormField label="Select Event" required>
                <Select value={formEventId} onChange={(e) => setFormEventId(e.target.value)}>
                  <option value="">Choose an event...</option>
                  {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
                </Select>
              </FormField>
              <FormField label="Album Name" required>
                <Input value={albumName} onChange={(e) => setAlbumName(e.target.value)} placeholder="e.g. Sports Day Finals" />
              </FormField>
            </div>
            <FormField label="Album Description">
              <Textarea rows={2} value={albumDesc} onChange={(e) => setAlbumDesc(e.target.value)} placeholder="Optional description..." />
            </FormField>

            <div style={{ padding: 14, borderRadius: 10, background: "var(--surface-secondary)", border: "1px dashed var(--border-strong)", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <div>
                  <strong style={{ fontSize: 13.5, color: "var(--heading)", display: "block" }}>Upload Multiple Images (Local Preview)</strong>
                  <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>New photos default to &ldquo;Consent Pending&rdquo; until verified.</span>
                </div>
                <label className="ps-btn ps-btn-sm" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Upload size={14} /> Select Images
                  <input type="file" accept="image/*" multiple onChange={(e) => handleSelectMultipleFiles(e)} style={{ display: "none" }} />
                </label>
              </div>

              {pendingPhotos.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
                  {pendingPhotos.map((p) => (
                    <div key={p.tempId} style={{ border: "1px solid var(--border)", borderRadius: 9, background: "#fff", overflow: "hidden" }}>
                      <img src={p.url} alt={p.name} style={{ width: "100%", height: 100, objectFit: "cover", display: "block" }} />
                      <div style={{ padding: 6, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
                        <span style={{ fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
                        <button type="button" onClick={() => setPendingPhotos((prev) => prev.filter((x) => x.tempId !== p.tempId))} style={{ border: 0, background: "transparent", color: "#DC2626", cursor: "pointer" }} aria-label="Remove preview">
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
              <Button variant="secondary" onClick={() => setMode("list")}>Cancel</Button>
              <button type="submit" style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 9, border: 0, background: "#16A34A", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
                <Save size={15} /> Save Album
              </button>
            </div>
          </form>
        </section>
      )}

      {/* EDIT ALBUM */}
      {mode === "edit-album" && activeAlbum && (
        <section className="ps-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>Edit Album Details</h2>
          <form onSubmit={handleSaveAlbumEdit} style={{ display: "grid", gap: 14 }}>
            <FormField label="Album Name" required>
              <Input value={albumName} onChange={(e) => setAlbumName(e.target.value)} />
            </FormField>
            <FormField label="Album Description">
              <Textarea rows={3} value={albumDesc} onChange={(e) => setAlbumDesc(e.target.value)} />
            </FormField>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setMode("album")}>Cancel</Button>
              <Button type="submit" variant="primary" icon={<Save size={14} />}>Save Changes</Button>
            </div>
          </form>
        </section>
      )}

      {/* ALBUM DETAILS */}
      {mode === "album" && activeAlbum && (
        <section className="ps-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: "var(--heading)" }}>{activeAlbum.name}</h2>
              <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
                {eventById.get(activeAlbum.eventId)?.name || activeAlbum.eventId} · {activeAlbum.photos.length} Photo(s)
              </p>
              {activeAlbum.description && (
                <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--text-primary)" }}>{activeAlbum.description}</p>
              )}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <label className="ps-btn ps-btn-sm ps-btn-primary" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Upload size={14} /> Add More Photos
                <input type="file" accept="image/*" multiple onChange={(e) => handleSelectMultipleFiles(e, activeAlbum.id)} style={{ display: "none" }} />
              </label>
              <Button size="sm" variant="secondary" icon={<Edit3 size={13} />} onClick={() => openEditAlbum(activeAlbum)}>Edit Album</Button>
              <Button size="sm" variant="danger" icon={<Trash2 size={13} />} onClick={() => handleDeleteAlbum(activeAlbum)}>Delete Album</Button>
            </div>
          </div>

          {activeAlbum.photos.length === 0 ? (
            <div style={{ padding: 36, textAlign: "center", color: "var(--text-muted)", background: "var(--surface-secondary)", borderRadius: 10 }}>
              No photos in this album yet. Click <strong>Add More Photos</strong> above.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 14 }}>
              {activeAlbum.photos.map((photo) => {
                const cs = CONSENT_STYLES[photo.consentStatus] || { tone: "neutral" };
                return (
                  <div key={photo.id} style={{ border: "1px solid var(--border)", borderRadius: 11, overflow: "hidden", background: "#fff", display: "flex", flexDirection: "column" }}>
                    <button
                      type="button"
                      onClick={() => setLightboxPhoto(photo)}
                      style={{ border: 0, padding: 0, background: "#0F172A", cursor: "pointer", height: 155, overflow: "hidden" }}
                    >
                      <img src={photo.url} alt={photo.name} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                    </button>
                    <div style={{ padding: 11, display: "flex", flexDirection: "column", gap: 8 }}>
                      <strong style={{ fontSize: 13.5, color: "var(--heading)" }}>{photo.name}</strong>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                        <StatusBadge tone={cs.tone}>{photo.consentStatus}</StatusBadge>
                      </div>
                      <Select
                        aria-label={`Consent for ${photo.name}`}
                        value={photo.consentStatus}
                        onChange={(e) => {
                          galleryActions.updatePhotoConsent(activeAlbum.id, photo.id, e.target.value);
                          setToast(`Updated consent for "${photo.name}".`);
                        }}
                        style={{ padding: "5px 8px", fontSize: 12 }}
                      >
                        {PHOTO_CONSENT_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                      </Select>
                      <div style={{ display: "flex", gap: 6, justifyContent: "space-between" }}>
                        <Button size="sm" variant="soft" icon={<Eye size={13} />} onClick={() => setLightboxPhoto(photo)}>View</Button>
                        <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} onClick={() => handleRemovePhoto(activeAlbum.id, photo)}>Remove</Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Lightbox Photo Modal */}
      {lightboxPhoto && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setLightboxPhoto(null)}>
          <div className="ps-modal" style={{ width: "min(96vw, 760px)", padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 17, color: "var(--heading)" }}>{lightboxPhoto.name}</h3>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setLightboxPhoto(null)} />
            </div>
            <img src={lightboxPhoto.url} alt={lightboxPhoto.name} style={{ width: "100%", maxHeight: "68vh", objectFit: "contain", borderRadius: 10, background: "#0F172A" }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, flexWrap: "wrap", gap: 8 }}>
              <StatusBadge tone={CONSENT_STYLES[lightboxPhoto.consentStatus]?.tone || "neutral"}>
                {lightboxPhoto.consentStatus}
              </StatusBadge>
              <Button variant="primary" size="sm" onClick={() => setLightboxPhoto(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
