import type {Note} from "../api";

type Props = {
    notes: Note[] | null;
    msg?: string;
    onOpen: (note: Note) => void;
    onEdit?: (note: Note) => void;
};

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, {dateStyle: "medium"});

const short = (s: string) => {
    const c = [...s];
  return c.length > 160 ? `${c.slice(0, 160).join("").trimEnd()}...` : s;
};

function NoteList({notes, msg, onOpen, onEdit}: Props) {
  if (msg) return <p className="error" role="alert">{msg}</p>;
  if (notes === null) return <p className="empty">Loading your notes...</p>;
    if (notes.length === 0) return <p className="empty">Nothing here yet. Add your first note.</p>;

  return (
    <ul className="list" aria-label="your notes">
        {notes.map((n, i) => {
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
              <button className="link small" type="button" onClick={() => (onEdit ?? onOpen)(n)} aria-label={`Edit ${name}`}>Edit</button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
export default NoteList;
