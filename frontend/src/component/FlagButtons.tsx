import {useRef, useState} from "react";
import type {Note} from "../api";
import type {FlagKey} from "../note_flags.ts";
import {card_colors, type CardColor} from "../note_colors.ts";
import LabelPicker from "./LabelPicker.tsx";
import {note_details} from "../note_stats.ts";
import {use_dismiss} from "../use_dismiss.ts";

type Props = {
    note: Note;
    busy?: boolean;
    onFlag: (note: Note, key: FlagKey) => void;
    onColor?: (note: Note, color: CardColor) => void;
    onArchive?: (note: Note) => void;
    onLabels?: (note: Note, labels: string[]) => void;
    onExport?: (note: Note) => void;
    allLabels?: string[];
    showDetails?: boolean;
};

type Popup = "" | "color" | "labels";

// star (important) toggle, plus the color picker, archive and label picker when their handlers are given;
// the labels stay the same and aria-pressed / aria-expanded say what is on
function FlagButtons({note, busy = false, onFlag, onColor, onArchive, onLabels, onExport, allLabels = [], showDetails = false}: Props) {
    const name = note.title || "Untitled";
    const [open, setOpen] = useState<Popup>("");
    const box = useRef<HTMLDivElement>(null);
    const color_btn = useRef<HTMLButtonElement>(null);
    const labels_btn = useRef<HTMLButtonElement>(null);
    const current = note.color ?? "default";
    const labels = note.labels ?? [];

    use_dismiss(!!open, box, open === "color" ? color_btn : labels_btn, () => setOpen(""));

    const flip = (popup: Popup) => setOpen(open === popup ? "" : popup);

    return (
        <div className="flags" ref={box}>
            <button className={note.important ? "flag on" : "flag"} type="button" aria-pressed={!!note.important}
                aria-label={`Important: ${name}`} title="Important" disabled={busy} onClick={() => onFlag(note, "important")}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
                </svg>
            </button>
            {onColor && <button ref={color_btn} className="flag" type="button" aria-label={`Color: ${name}`} title="Color"
                aria-expanded={open === "color"} aria-haspopup="true" disabled={busy} onClick={() => flip("color")}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.7-.8 1.7-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4.2-4-7.7-9-7.7z" />
                    <circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7.5" r="1" /><circle cx="14.5" cy="7.5" r="1" /><circle cx="17" cy="11" r="1" />
                </svg>
            </button>}
            {onLabels && <button ref={labels_btn} className={labels.length ? "flag on" : "flag"} type="button" aria-label={`Labels: ${name}`}
                title="Labels" aria-expanded={open === "labels"} aria-haspopup="true" disabled={busy} onClick={() => flip("labels")}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.3" /></svg>
            </button>}
            {showDetails && <span className="details">
                {/* the popup opens on hover or keyboard focus; Escape closes it */}
                <button className="flag" type="button" aria-label={`Details: ${name}`} aria-describedby={`details-${note.id}`}
                    onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.blur(); }}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></svg>
                </button>
                <span className="details-tip" role="tooltip" id={`details-${note.id}`}>
                    <dl>
                        {note_details(note).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                    </dl>
                </span>
            </span>}
            {onArchive && <button className={note.archived ? "flag on" : "flag"} type="button" aria-pressed={!!note.archived}
                aria-label={`Archive: ${name}`} title={note.archived ? "Unarchive" : "Archive"} disabled={busy} onClick={() => onArchive(note)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v4H3zM5 9v10h14V9M10 13h4" /></svg>
            </button>}
            {onExport && <button className="flag" type="button" aria-label={`Export: ${name}`} title="Export" onClick={() => onExport(note)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 17v4h16v-4" /></svg>
            </button>}
            {onColor && open === "color" && <div className="color-pop" role="group" aria-label={`Card color: ${name}`}>
                {card_colors.map((c) => (
                    <button key={c.name} type="button" className={`swatch-btn sw-${c.name}`} aria-label={`${c.label} color`} title={c.label} disabled={busy}
                        aria-pressed={current === c.name} onClick={() => { setOpen(""); onColor(note, c.name); }} />
                ))}
            </div>}
            {onLabels && open === "labels" && <LabelPicker id={note.id} name={name} labels={labels} allLabels={allLabels} busy={busy}
                onChange={(next) => onLabels(note, next)} />}
        </div>
    );
}
export default FlagButtons;
