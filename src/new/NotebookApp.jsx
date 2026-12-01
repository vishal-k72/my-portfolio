import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../new/supabaseClient";
import "./notebook.css";

/**
 * Drop this component + supabaseClient.js + notebook.css into your project.
 * Usage: <NotebookApp /> anywhere in your app (e.g. a route/page).
 *
 * Requires the `notes` table from schema.sql.
 * If you are not using Supabase Auth, remove the user_id filter below
 * and the RLS policies (see note at the bottom of schema.sql).
 */

export default function NotebookApp() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [collapsed, setCollapsed] = useState({}); // heading -> bool

  // form state for adding a new note
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ heading: "", title: "", content: "" });
  const [saving, setSaving] = useState(false);

  // edit state for the open note
  const [editMode, setEditMode] = useState(false);
  const [editContent, setEditContent] = useState("");

  useEffect(() => {
    fetchNotes();
  }, []);

  async function fetchNotes() {
    setLoading(true);
    setError(null);

    // if you use Supabase Auth, this pulls only the logged-in user's notes
    // (RLS also enforces this server-side)
    const { data, error } = await supabase
      .from("notes")
      .select("*")
      .order("heading", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      setError(error.message);
    } else {
      setNotes(data || []);
      if (data && data.length && !selectedId) {
        setSelectedId(data[0].id);
      }
    }
    setLoading(false);
  }

  // group notes by heading
  const grouped = useMemo(() => {
    const map = {};
    for (const n of notes) {
      if (!map[n.heading]) map[n.heading] = [];
      map[n.heading].push(n);
    }
    return map;
  }, [notes]);

  const selectedNote = notes.find((n) => n.id === selectedId) || null;

  function toggleHeading(heading) {
    setCollapsed((prev) => ({ ...prev, [heading]: !prev[heading] }));
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (!form.heading.trim() || !form.title.trim()) return;

    setSaving(true);
    const { data: userData } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("notes")
      .insert([
        {
          heading: form.heading.trim(),
          title: form.title.trim(),
          content: form.content,
          user_id: userData?.user?.id, // omit/ignore this line if not using auth
        },
      ])
      .select()
      .single();

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setNotes((prev) => [...prev, data]);
    setSelectedId(data.id);
    setForm({ heading: "", title: "", content: "" });
    setShowForm(false);
  }

  async function handleDeleteNote(id) {
    const ok = window.confirm("Delete this note?");
    if (!ok) return;

    const { error } = await supabase.from("notes").delete().eq("id", id);
    if (error) {
      setError(error.message);
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function startEdit() {
    setEditContent(selectedNote?.content || "");
    setEditMode(true);
  }

  async function saveEdit() {
    const { data, error } = await supabase
      .from("notes")
      .update({ content: editContent })
      .eq("id", selectedNote.id)
      .select()
      .single();

    if (error) {
      setError(error.message);
      return;
    }
    setNotes((prev) => prev.map((n) => (n.id === data.id ? data : n)));
    setEditMode(false);
  }

  return (
    <div className="nb-app">
      {/* ---------- NAV ---------- */}
      <header className="nb-nav">
        <div className="nb-nav-title">📓 My Notebook</div>
        <button className="nb-btn nb-btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Cancel" : "+ New Note"}
        </button>
      </header>

      {showForm && (
        <form className="nb-new-form" onSubmit={handleAddNote}>
          <input
            className="nb-input"
            placeholder="Heading (e.g. React, DSA, System Design)"
            value={form.heading}
            onChange={(e) => setForm({ ...form, heading: e.target.value })}
            required
          />
          <input
            className="nb-input"
            placeholder="Note title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <textarea
            className="nb-textarea"
            placeholder="Write your note..."
            rows={4}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
          />
          <button className="nb-btn nb-btn-primary" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Note"}
          </button>
        </form>
      )}

      {error && <div className="nb-error">⚠ {error}</div>}

      {/* ---------- BODY: sidebar + detail ---------- */}
      <div className="nb-body">
        {/* LEFT: headings + notes */}
        <aside className="nb-sidebar">
          {loading && <div className="nb-muted">Loading notes...</div>}
          {!loading && Object.keys(grouped).length === 0 && (
            <div className="nb-muted">No notes yet. Add your first one!</div>
          )}

          {Object.entries(grouped).map(([heading, items]) => (
            <div className="nb-heading-group" key={heading}>
              <div className="nb-heading" onClick={() => toggleHeading(heading)}>
                <span>{collapsed[heading] ? "▸" : "▾"} {heading}</span>
                <span className="nb-count">{items.length}</span>
              </div>

              {!collapsed[heading] && (
                <ul className="nb-note-list">
                  {items.map((note) => (
                    <li
                      key={note.id}
                      className={`nb-note-item ${selectedId === note.id ? "active" : ""}`}
                      onClick={() => {
                        setSelectedId(note.id);
                        setEditMode(false);
                      }}
                    >
                      <span className="nb-note-title">{note.title}</span>
                      <button
                        className="nb-note-delete"
                        title="Delete note"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNote(note.id);
                        }}
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </aside>

        {/* RIGHT: fixed panel, note content scrolls inside */}
        <main className="nb-detail">
          {!selectedNote && <div className="nb-muted nb-center">Select a note to view it here.</div>}

          {selectedNote && (
            <div className="nb-detail-inner">
              <div className="nb-detail-header">
                <div>
                  <div className="nb-detail-heading-tag">{selectedNote.heading}</div>
                  <h2 className="nb-detail-title">{selectedNote.title}</h2>
                </div>
                <div className="nb-detail-actions">
                  {!editMode ? (
                    <button className="nb-btn" onClick={startEdit}>Edit</button>
                  ) : (
                    <>
                      <button className="nb-btn nb-btn-primary" onClick={saveEdit}>Save</button>
                      <button className="nb-btn" onClick={() => setEditMode(false)}>Cancel</button>
                    </>
                  )}
                </div>
              </div>

              <div className="nb-detail-scroll">
                {!editMode ? (
                  <p className="nb-detail-content">{selectedNote.content || "(empty note)"}</p>
                ) : (
                  <textarea
                    className="nb-textarea nb-edit-textarea"
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                  />
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
