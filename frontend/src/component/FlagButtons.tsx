import {useEffect, useRef, useState} from "react";
import type {Note} from "../api";
import type {FlagKey} from "../note_flags.ts";
import {card_colors, type CardColor} from "../note_colors.ts";

type Props = {
    note: Note;
    busy?: boolean;
    onFlag: (note: Note, key: FlagKey) => void;
    onColor?: (note: Note, color: CardColor) => void;
    onArchive?: (note: Note) => void;
};

// star (important) toggle, and the card color picker when onColor is given;
// the labels stay the same and aria-pressed says what is on
function FlagButtons({note, busy = false, onFlag, onColor, onArchive}: Props) {
    const name = note.title || "Untitled";
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);
    const current = note.color ?? "default";

    // a click outside the picker or Escape closes it
    useEffect(() => {
        if (!open) return;
        const outside = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
        const escape = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            setOpen(false);
            toggle.current?.focus();
        };
        document.addEventListener("mousedown", outside);
        document.addEventListener("keydown", escape);
        return () => {
            document.removeEventListener("mousedown", outside);
            document.removeEventListener("keydown", escape);
        };
    }, [open]);

    return (
        <div className="flags" ref={box}>
            <button className={note.important ? "flag on" : "flag"} type="button" aria-pressed={!!note.important}
                aria-label={`Important: ${name}`} title="Important" disabled={busy} onClick={() => onFlag(note, "important")}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
                </svg>
            </button>
            {onColor && <button ref={toggle} className="flag" type="button" aria-label={`Color: ${name}`} title="Color"
                aria-expanded={open} aria-haspopup="true" disabled={busy} onClick={() => setOpen(!open)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.7-.8 1.7-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4.2-4-7.7-9-7.7z" />
                    <circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7.5" r="1" /><circle cx="14.5" cy="7.5" r="1" /><circle cx="17" cy="11" r="1" />
                </svg>
            </button>}
            {onArchive && <button className={note.archived ? "flag on" : "flag"} type="button" aria-pressed={!!note.archived}
                aria-label={`Archive: ${name}`} title={note.archived ? "Unarchive" : "Archive"} disabled={busy} onClick={() => onArchive(note)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v4H3zM5 9v10h14V9M10 13h4" /></svg>
            </button>}
            {onColor && open && <div className="color-pop" role="group" aria-label={`Card color: ${name}`}>
                {card_colors.map((c) => (
                    <button key={c.name} type="button" className={`swatch-btn sw-${c.name}`} aria-label={`${c.label} color`} title={c.label}
                        aria-pressed={current === c.name} onClick={() => { setOpen(false); onColor(note, c.name); }} />
                ))}
            </div>}
        </div>
    );
}
export default FlagButtons;
