import {useState} from "react";
import {label_problem, labels_max, toggle_label} from "../note_labels.ts";

type Props = {
    id: string; // for the error's element id
    name: string;
    labels: string[];
    allLabels: string[];
    busy?: boolean;
    onChange: (labels: string[]) => void;
};

// the list of labels to tick, and a box to make a new one; used on the cards and in the editor
function LabelPicker({id, name, labels, allLabels, busy = false, onChange}: Props) {
    const [draft, setDraft] = useState("");
    const [problem, setProblem] = useState("");
    // the note's own labels first, then the others in use, each once
    const choices = [...labels, ...allLabels.filter((l) => !labels.some((m) => m.toLowerCase() === l.toLowerCase()))];
    const full = labels.length >= labels_max;

    const add = () => {
        if (busy) return; // Enter still works in the box while a save is going on
        const bad = label_problem(draft, labels);
        setProblem(bad);
        if (bad) return;
        onChange([...labels, draft.trim()]);
        setDraft("");
    };

    return (
        <div className="label-pop" role="group" aria-label={`Labels for ${name}`}>
            <p className="label-pop-title">Label note</p>
            {choices.length > 0 && <ul className="label-choices">
                {choices.map((l) => (
                    <li key={l}>
                        <label>
                            <input type="checkbox" checked={labels.includes(l)} disabled={busy || (full && !labels.includes(l))}
                                onChange={() => onChange(toggle_label(labels, l))} />
                            <span>{l}</span>
                        </label>
                    </li>
                ))}
            </ul>}
            {/* not a form: in the editor it would be a form inside a form, and Enter would save the note */}
            <div className="label-new">
                <input aria-label="New label" placeholder="Create label" value={draft} maxLength={60} disabled={busy}
                    onChange={(e) => { setDraft(e.target.value); setProblem(""); }}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
                    aria-invalid={problem ? true : undefined} aria-describedby={problem ? `label-error-${id}` : undefined} />
                <button className="link small" type="button" disabled={busy} onClick={add}>Add</button>
            </div>
            {problem && <p className="field-error" id={`label-error-${id}`}>{problem}</p>}
        </div>
    );
}
export default LabelPicker;
