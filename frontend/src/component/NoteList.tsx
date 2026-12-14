import {useMemo, useState} from "react";
import type {Note} from "../api";
import {search_notes, type NoteSort} from "../search_notes";

type Props = {
    notes: Note[] | null;
    msg?: string;
    listMsg?: string;
    deleting?: string;
    onOpen: (note: Note) => void;
    onEdit?: (note: Note) => void;
    onDelete?: (note: Note) => void;
};

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, {dateStyle: "medium"});

const short = (s: string) => {
    const c = [...s];
  return c.length > 160 ? `${c.slice(0, 160).join("").trimEnd()}...` : s;
};

function NoteList({notes, msg, listMsg, deleting, onOpen, onEdit, onDelete}: Props) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<NoteSort>("newest");
  const visibleNotes = useMemo(() => search_notes(notes ?? [], query, sort), [notes, query, sort]);

  if (notes === null) {
    const error = msg || listMsg;
    return error ? <p className="error" role="alert">{error}</p> : <p className="empty">Loading your notes...</p>;
  }

  return (
    <>
      {msg && <p className="error" role="alert">{msg}</p>}
      {listMsg && <p className="error" role="alert">{listMsg}</p>}
      <div className="note-search">
        <input
          type="search"
          aria-label="Search notes"
          placeholder="Search notes"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select aria-label="Sort notes" value={sort} onChange={(event) => setSort(event.target.value as NoteSort)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>
      {notes.length === 0 && !query.trim() && <p className="empty">Nothing here yet. Add your first note.</p>}
      {(notes.length > 0 || query.trim()) && <ul className="list" aria-label="your notes">
        {visibleNotes.length === 0 ? (
          <li className="empty" role="status">No notes match your search</li>
        ) : visibleNotes.map((n, i) => {
          const name = n.title || "Untitled";
        return (
          <li className={`card ${i % 2 === 0 ? "dark" : "light"}`} key={n.id}>
            <h2 className="card-title">
                <span className="title-btn">
                  <button className="card-title link" type="button" onClick={() => onOpen(n)}>{name}</button>
                </span>
            </h2>
              {n.content && <p className="card-text">{short(n.content)}</p>}
            <div className="row">
                <time className="meta" dateTime={n.updatedAt}>{when(n.updatedAt)}</time>
              <div className="card-links">
                <button className="link small" type="button" onClick={() => (onEdit ?? onOpen)(n)} aria-label={`Edit ${name}`}>Edit</button>
                {onDelete && <button className="link small" type="button" onClick={() => onDelete(n)} disabled={!!deleting}
                  aria-label={`Remove ${name}`}>{deleting === n.id ? "Removing..." : "Remove"}</button>}
              </div>
            </div>
          </li>
        );
      })}
      </ul>}
    </>
  );
}
export default NoteList;
