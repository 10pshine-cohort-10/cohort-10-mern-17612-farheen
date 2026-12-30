import type {Note} from "../api";
import type {FlagKey} from "../note_flags.ts";
import {time_label} from "../note_time.ts";
import FlagButtons from "./FlagButtons.tsx";
import {title_class} from "../note_title_style.ts";

type Props = {
    notes: Note[];
    deleting?: string;
    flagging?: string;
    onOpen: (note: Note) => void;
    onEdit: (note: Note) => void;
    onDelete: (note: Note) => void;
    onFlag: (note: Note, key: FlagKey) => void;
    onExport?: (note: Note) => void;
};

// the same notes as the grid, one row each; same buttons and labels as the cards
function NoteTable({notes, deleting, flagging, onOpen, onEdit, onDelete, onFlag, onExport}: Props) {
    return (
        <div className="table-wrap">
            <table className="note-table" aria-label="your notes">
                <thead>
                    <tr>
                        <th scope="col"><span className="sr-only">Star</span></th>
                        <th scope="col">Title</th>
                        <th scope="col">Created</th>
                        <th scope="col">Updated</th>
                        <th scope="col"><span className="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody>
                    {notes.map((n) => {
                        const name = n.title || "Untitled";
                        return (
                            <tr key={n.id}>
                                <td><FlagButtons note={n} busy={flagging === n.id} onFlag={onFlag} /></td>
                                <th scope="row" className={title_class(n)}><button className="title-btn" type="button" onClick={() => onOpen(n)}>{name}</button></th>
                                <td><time className="meta" dateTime={n.createdAt}>{time_label(n.createdAt)}</time></td>
                                <td><time className="meta" dateTime={n.updatedAt}>{time_label(n.updatedAt)}</time></td>
                                <td>
                                    <div className="card-links">
                                        <button className="link small" type="button" onClick={() => onEdit(n)} aria-label={`Edit ${name}`}>Edit</button>
                                        {onExport && <button className="link small" type="button" onClick={() => onExport(n)} aria-label={`Export ${name}`}>Export</button>}
                                        <button className="link small" type="button" onClick={() => onDelete(n)} disabled={!!deleting}
                                            aria-label={`Remove ${name}`}>{deleting === n.id ? "Removing..." : "Remove"}</button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
export default NoteTable;
