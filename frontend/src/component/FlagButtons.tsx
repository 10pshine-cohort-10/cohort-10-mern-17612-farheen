import {useEffect, useRef, useState, type FormEvent} from "react";
import type {Note} from "../api";
import type {FlagKey} from "../note_flags.ts";
import {card_colors, type CardColor} from "../note_colors.ts";
import {label_problem, toggle_label} from "../note_labels.ts";
import {note_details} from "../note_stats.ts";

type Props = {
    note: Note;
    busy?: boolean;
    onFlag: (note: Note, key: FlagKey) => void;
    onColor?: (note: Note, color: CardColor) => void;
    onArchive?: (note: Note) => void;
    onLabels?: (note: Note, labels: string[]) => void;
    allLabels?: string[];
    showDetails?: boolean;
};

type Popup = "" | "color" | "labels";

// star (important) toggle, plus the color picker, archive and label picker when their handlers are given;
// the labels stay the same and aria-pressed / aria-expanded say what is on
function FlagButtons({note, busy = false, onFlag, onColor, onArchive, onLabels, allLabels = [], showDetails = false}: Props) {
    const name = note.title || "Untitled";
    const [open, setOpen] = useState<Popup>("");
    const [draft, setDraft] = useState("");
    const [problem, setProblem] = useState("");
    const box = useRef<HTMLDivElement>(null);
    const color_btn = useRef<HTMLButtonElement>(null);
    const labels_btn = useRef<HTMLButtonElement>(null);
    const current = note.color ?? "default";
    const labels = note.labels ?? [];
    // the note's own labels first, then the others in use, each once
    const choices = [...labels, ...allLabels.filter((l) => !labels.some((m) => m.toLowerCase() === l.toLowerCase()))];

    // a click outside the picker or Escape closes it
    useEffect(() => {
        if (!open) return;
        const back = open === "color" ? color_btn : labels_btn;
        const outside = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(""); };
        const escape = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            setOpen("");
            back.current?.focus();
        };
        document.addEventListener("mousedown", outside);
        document.addEventListener("keydown", escape);
        return () => {
            document.removeEventListener("mousedown", outside);
            document.removeEventListener("keydown", escape);
        };
    }, [open]);

    const flip = (popup: Popup) => {
        setProblem("");
        setOpen(open === popup ? "" : popup);
    };

    const add = (e: FormEvent) => {
        e.preventDefault();
        if (!onLabels) return;
        const bad = label_problem(draft, labels);
        setProblem(bad);
        if (bad) return;
        onLabels(note, [...labels, draft.trim()]);
        setDraft("");
    };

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
            {onColor && open === "color" && <div className="color-pop" role="group" aria-label={`Card color: ${name}`}>
                {card_colors.map((c) => (
                    <button key={c.name} type="button" className={`swatch-btn sw-${c.name}`} aria-label={`${c.label} color`} title={c.label}
                        aria-pressed={current === c.name} onClick={() => { setOpen(""); onColor(note, c.name); }} />
                ))}
            </div>}
            {onLabels && open === "labels" && <div className="label-pop" role="group" aria-label={`Labels for ${name}`}>
                <p className="label-pop-title">Label note</p>
                {choices.length > 0 && <ul className="label-choices">
                    {choices.map((l) => (
                        <li key={l}>
                            <label>
                                <input type="checkbox" checked={labels.includes(l)} disabled={busy}
                                    onChange={() => onLabels(note, toggle_label(labels, l))} />
                                <span>{l}</span>
                            </label>
                        </li>
                    ))}
                </ul>}
                <form className="label-new" onSubmit={add}>
                    <input aria-label="New label" placeholder="Create label" value={draft} maxLength={60}
                        onChange={(e) => { setDraft(e.target.value); setProblem(""); }}
                        aria-invalid={problem ? true : undefined} aria-describedby={problem ? `label-error-${note.id}` : undefined} />
                    <button className="link small" type="submit" disabled={busy}>Add</button>
                </form>
                {problem && <p className="field-error" id={`label-error-${note.id}`}>{problem}</p>}
            </div>}
        </div>
    );
}
export default FlagButtons;
