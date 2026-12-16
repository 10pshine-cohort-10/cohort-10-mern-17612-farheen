import {useState} from "react";
import type {Note} from "../api";
import type {FlagKey} from "../note_flags.ts";
import FlagButtons from "./FlagButtons.tsx";
import {color_class, type CardColor} from "../note_colors.ts";
import {to_plain} from "../rich_text.ts";
import NoteTimes from "./NoteTimes.tsx";

type Props = {
    notes: Note[] | null;
    msg?: string;
    listMsg?: string;
    deleting?: string;
    onOpen: (note: Note) => void;
    onEdit?: (note: Note) => void;
    onDelete?: (note: Note) => void;
    onFlag?: (note: Note, key: FlagKey) => void;
    onColor?: (note: Note, color: CardColor) => void;
    onArchive?: (note: Note) => void;
    onLabels?: (note: Note, labels: string[]) => void;
    allLabels?: string[];
    flagging?: string;
    emptyText?: string;
};


const short = (s: string) => {
    const c = [...s];
  return c.length > 160 ? `${c.slice(0, 160).join("").trimEnd()}...` : s;
};

function NoteList({notes, msg, listMsg, deleting, onOpen, onEdit, onDelete, onFlag, onColor, onArchive, onLabels, allLabels, flagging, emptyText = "Nothing here yet. Add your first note."}: Props) {
  // cards whose full text is shown (Show more / Show less)
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) => setExpanded((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
  });

  if (notes === null) {
    const error = msg || listMsg;
    return error ? <p className="error" role="alert">{error}</p> : <p className="empty">Loading your notes...</p>;
  }

  return (
    <>
      {msg && <p className="error" role="alert">{msg}</p>}
      {listMsg && <p className="error" role="alert">{listMsg}</p>}
      {notes.length === 0 && <p className="empty">{emptyText}</p>}
      {notes.length > 0 && <ul className="list" aria-label="your notes">
        {notes.map((n, i) => {
          const name = n.title || "Untitled";
          const text = to_plain(n.content);
          const long = [...text].length > 160;
          const open = expanded.has(n.id);
          const text_id = `note-text-${n.id}`;
        return (
          <li className={`card ${color_class(n.color) || (i % 2 === 0 ? "dark" : "light")}`} key={n.id}>
            <h2 className="card-title">
                <span className="title-btn">
                  <button className="card-title link" type="button" onClick={() => onOpen(n)}>{name}</button>
                </span>
            </h2>
              {onFlag && <FlagButtons note={n} busy={flagging === n.id} onFlag={onFlag} onColor={onColor} onArchive={onArchive}
                onLabels={onLabels} allLabels={allLabels} showDetails />}
              {(n.labels ?? []).length > 0 && <ul className="label-chips" aria-label={`Labels of ${name}`}>
                {(n.labels ?? []).map((l) => <li key={l}>{l}</li>)}
              </ul>}
              {text && <p className="card-text" id={long ? text_id : undefined}>{open ? text : short(text)}</p>}
              {long && <button className="link small more" type="button" aria-expanded={open} aria-controls={text_id}
                onClick={() => toggle(n.id)}>{open ? "Show less" : "Show more"}</button>}
            <div className="row">
                <NoteTimes note={n} />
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
