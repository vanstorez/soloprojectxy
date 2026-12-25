"use client";

import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";

type JournalCategory = "Global Cue" | "Institutional Move" | "Macro Thesis";
type Conviction = "Low" | "Medium" | "High";

type JournalEntry = {
  id: string;
  date: string;
  title: string;
  category: JournalCategory;
  notes: string;
  conviction: Conviction;
  updatedAt: string;
};

const STORAGE_KEY = "soloxempire-journal-v1";
const categories: JournalCategory[] = ["Global Cue", "Institutional Move", "Macro Thesis"];
const convictions: Conviction[] = ["Low", "Medium", "High"];
const pendingSnapshot = "__solox_journal_pending__";
const unavailableSnapshot = "__solox_journal_unavailable__";

function subscribeJournal(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("solox-journal-update", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("solox-journal-update", callback);
  };
}

function getJournalSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch (error) {
    console.error("Could not access the local journal:", error);
    return unavailableSnapshot;
  }
}

function getServerJournalSnapshot() {
  return pendingSnapshot;
}

function parseJournalSnapshot(snapshot: string): { entries: JournalEntry[]; invalid: boolean } {
  if (snapshot === pendingSnapshot || !snapshot) return { entries: [], invalid: false };
  if (snapshot === unavailableSnapshot) return { entries: [], invalid: true };
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!Array.isArray(parsed) || !parsed.every(isJournalEntry)) {
      return { entries: [], invalid: true };
    }
    return { entries: parsed, invalid: false };
  } catch (error) {
    console.error("Could not parse the local journal:", error);
    return { entries: [], invalid: true };
  }
}

function isJournalEntry(value: unknown): value is JournalEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.id === "string" &&
    typeof entry.date === "string" &&
    typeof entry.title === "string" &&
    categories.includes(entry.category as JournalCategory) &&
    typeof entry.notes === "string" &&
    convictions.includes(entry.conviction as Conviction) &&
    typeof entry.updatedAt === "string";
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function currentDate() {
  return new Date().toISOString().slice(0, 10);
}

export function JournalClient() {
  const storageSnapshot = useSyncExternalStore(
    subscribeJournal,
    getJournalSnapshot,
    getServerJournalSnapshot,
  );
  const journal = useMemo(() => parseJournalSnapshot(storageSnapshot), [storageSnapshot]);
  const entries = journal.entries;
  const ready = storageSnapshot !== pendingSnapshot;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(currentDate);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<JournalCategory>("Global Cue");
  const [notes, setNotes] = useState("");
  const [conviction, setConviction] = useState<Conviction>("Medium");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function persist(nextEntries: JournalEntry[]) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEntries));
      window.dispatchEvent(new Event("solox-journal-update"));
      setError("");
      setNotice("Saved on this device.");
      return true;
    } catch (saveError) {
      console.error("Could not save the local journal:", saveError);
      setError("The journal could not be saved in this browser. Check available local storage.");
      return false;
    }
  }

  function resetForm() {
    setEditingId(null);
    setDate(currentDate());
    setTitle("");
    setCategory("Global Cue");
    setNotes("");
    setConviction("Medium");
  }

  function submitEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const now = new Date().toISOString();
    const entry: JournalEntry = {
      id: editingId ?? (globalThis.crypto?.randomUUID?.() ?? `journal-${Date.now()}`),
      date,
      title: title.trim(),
      category,
      notes: notes.trim(),
      conviction,
      updatedAt: now,
    };
    const nextEntries = editingId
      ? entries.map((existing) => existing.id === editingId ? entry : existing)
      : [entry, ...entries];
    if (persist(nextEntries)) resetForm();
  }

  function editEntry(entry: JournalEntry) {
    setEditingId(entry.id);
    setDate(entry.date);
    setTitle(entry.title);
    setCategory(entry.category);
    setNotes(entry.notes);
    setConviction(entry.conviction);
    setNotice("");
  }

  function deleteEntry(id: string) {
    persist(entries.filter((entry) => entry.id !== id));
    if (editingId === id) resetForm();
  }

  function deleteAllEntries() {
    if (window.confirm("Delete every journal entry saved in this browser? This cannot be undone.")) {
      persist([]);
      resetForm();
    }
  }

  function exportEntries(format: "json" | "csv") {
    const content = format === "json"
      ? JSON.stringify(entries, null, 2)
      : [
          ["Date", "Title", "Category", "Personal notes", "Conviction", "Updated at"].map(csvCell).join(","),
          ...entries.map((entry) => [
            entry.date,
            entry.title,
            entry.category,
            entry.notes,
            entry.conviction,
            entry.updatedAt,
          ].map(csvCell).join(",")),
        ].join("\r\n");
    const blob = new Blob([content], {
      type: format === "json" ? "application/json" : "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `soloxempire-journal.${format}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="dashboard-page">
      <section className="dashboard-hero">
        <div>
          <span className="eyebrow">PRIVATE · THIS DEVICE ONLY</span>
          <h1>Research journal</h1>
          <p>Record personal observations. Notes and conviction labels are yours and are not generated recommendations.</p>
        </div>
        <div className="export-actions">
          <button className="secondary-button" disabled={!ready || journal.invalid || !entries.length} onClick={() => exportEntries("json")} type="button">
            <Download size={15} /> Export JSON
          </button>
          <button className="secondary-button" disabled={!ready || journal.invalid || !entries.length} onClick={() => exportEntries("csv")} type="button">
            <Download size={15} /> Export CSV
          </button>
        </div>
      </section>

      <div className="journal-layout">
        <form className="journal-form" onSubmit={submitEntry}>
          <div className="section-heading">
            <div><span className="eyebrow">PERSONAL NOTES</span><h2>{editingId ? "Edit entry" : "New entry"}</h2></div>
          </div>
          <label>
            Date
            <input onChange={(event) => setDate(event.target.value)} required type="date" value={date} />
          </label>
          <label>
            Title or subject
            <input maxLength={160} onChange={(event) => setTitle(event.target.value)} required value={title} />
          </label>
          <label>
            Category
            <select onChange={(event) => setCategory(event.target.value as JournalCategory)} value={category}>
              {categories.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label>
            Personal notes
            <textarea maxLength={5000} onChange={(event) => setNotes(event.target.value)} rows={5} value={notes} />
          </label>
          <label>
            Conviction (personal note only)
            <select onChange={(event) => setConviction(event.target.value as Conviction)} value={conviction}>
              {convictions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          {(error || journal.invalid) && <p className="inline-notice" role="alert">{error || "The saved journal could not be read. Existing local data was left unchanged."}</p>}
          {notice && <p className="journal-notice" role="status">{notice}</p>}
          <div className="form-actions">
            <button className="primary-button" disabled={!ready || journal.invalid} type="submit">
              <Plus size={16} /> {editingId ? "Save changes" : "Add entry"}
            </button>
            {editingId && <button className="secondary-button" onClick={resetForm} type="button">Cancel edit</button>}
          </div>
        </form>

        <section aria-labelledby="journal-entries-heading" className="journal-entries">
          <div className="section-heading">
            <div><span className="eyebrow">LOCAL STORAGE</span><h2 id="journal-entries-heading">Your entries</h2></div>
            <div className="heading-actions">
              <span className="section-note">{entries.length} {entries.length === 1 ? "entry" : "entries"}</span>
              {entries.length > 0 && (
                <button className="text-button" disabled={journal.invalid} onClick={deleteAllEntries} type="button">
                  Delete all
                </button>
              )}
            </div>
          </div>
          {!ready ? (
            <div aria-label="Loading journal" className="journal-entry skeleton" />
          ) : entries.length ? (
            <div className="journal-entry-list">
              {entries.map((entry) => (
                <article className="journal-entry" key={entry.id}>
                  <div className="journal-entry-meta">
                    <span className="category-badge">{entry.category}</span>
                    <time dateTime={entry.date}>{entry.date}</time>
                  </div>
                  <h3>{entry.title}</h3>
                  <p>{entry.notes || "No personal notes."}</p>
                  <div className="journal-entry-bottom">
                    <span>Personal conviction: <strong>{entry.conviction}</strong></span>
                    <div className="entry-actions">
                      <button aria-label={`Edit ${entry.title}`} onClick={() => editEntry(entry)} type="button"><Pencil size={15} /> Edit</button>
                      <button aria-label={`Delete ${entry.title}`} onClick={() => deleteEntry(entry.id)} type="button"><Trash2 size={15} /> Delete</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-panel">Your personal notes stay in this browser and are not uploaded.</div>
          )}
        </section>
      </div>
    </div>
  );
}
