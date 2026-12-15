import type {Note} from "../api";
import type {FlagKey} from "../note_flags.ts";

type Props = {
    note: Note;
    busy?: boolean;
    onFlag: (note: Note, key: FlagKey) => void;
};

// star (important) and pin toggles; the label stays the same and aria-pressed says if it is on
function FlagButtons({note, busy = false, onFlag}: Props) {
    const name = note.title || "Untitled";
    return (
        <div className="flags">
            <button className={note.important ? "flag on" : "flag"} type="button" aria-pressed={!!note.important}
                aria-label={`Important: ${name}`} title="Important" disabled={busy} onClick={() => onFlag(note, "important")}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
                </svg>
            </button>
            <button className={note.pinned ? "flag on" : "flag"} type="button" aria-pressed={!!note.pinned}
                aria-label={`Pin: ${name}`} title="Pin" disabled={busy} onClick={() => onFlag(note, "pinned")}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9 3h6l-1 6 3 3v2h-4v6l-1 1-1-1v-6H7v-2l3-3z" />
                </svg>
            </button>
        </div>
    );
}
export default FlagButtons;
