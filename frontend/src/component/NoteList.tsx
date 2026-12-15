import type {Note} from "../api";

type Props = {
    notes: Note[] | null;
    msg?: string;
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

function NoteList({notes, msg = "", deleting = "", onOpen, onEdit = onOpen, onDelete}: Props) {
  if (notes === null) {
    return msg ? <p className="error" role="alert">{msg}</p> : <p className="empty">Loading your notes...</p>;
  }

  return (
    <>
        {msg && <p className="error" role="alert">{msg}</p>}
      {notes.length === 0 && <p className="empty">Nothing here yet. Add your first note.</p>}
        {notes.length > 0 && (
        <ul className="list" aria-label="your notes">
            {notes.map((n, i) => {
              const name = n.title || "Untitled";
            return (
              <li className={`card ${i % 2 === 0 ? "dark" : "light"}`} key={n.id}>
                <h2 className="card-title">
                    <button className="card-title link" type="button" onClick={() => onOpen(n)}>{name}</button>
                </h2>
                  {n.content && <p className="card-text">{short(n.content)}</p>}
                <div className="row">
                    <time className="meta" dateTime={n.updatedAt}>{when(n.updatedAt)}</time>
                  <div className="card-links">
                      <button className="title-btn" type="button" onClick={() => onEdit(n)} aria-label={`Edit ${name}`}>Edit</button>
                    {onDelete && <button className="link small" type="button" onClick={() => onDelete(n)} disabled={!!deleting}
                      aria-label={`Remove ${name}`}>{deleting === n.id ? "Removing..." : "Remove"}</button>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
export default NoteList;
