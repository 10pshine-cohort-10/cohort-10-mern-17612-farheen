import {useRef, useState} from "react";
import {use_dismiss} from "../use_dismiss.ts";
import LabelPicker from "./LabelPicker.tsx";

type Props = {
    labels: string[];
    allLabels: string[];
    busy: boolean;
    onChange: (labels: string[]) => void;
};

// the editor's labels: each with a remove button, and the picker; saved together with the note
function LabelField({labels, allLabels, busy, onChange}: Props) {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    use_dismiss(open, box, button, () => setOpen(false));

    return (
        <div className="label-field" ref={box}>
            <button ref={button} type="button" className="fmt" aria-expanded={open} disabled={busy} onClick={() => setOpen(!open)}>
                {labels.length ? "Change labels" : "Add label"}
            </button>
            {labels.length > 0 && <ul className="label-chips" aria-label="Labels of this note">
                {labels.map((l) => (
                    <li key={l}>{l}
                        <button type="button" aria-label={`Remove label ${l}`} disabled={busy}
                            onClick={() => { onChange(labels.filter((x) => x !== l)); button.current?.focus(); }}>×</button>
                    </li>
                ))}
            </ul>}
            {open && <LabelPicker id="editor" name="this note" labels={labels} allLabels={allLabels} busy={busy} onChange={onChange} />}
        </div>
    );
}
export default LabelField;
