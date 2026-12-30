import {useState, type FormEvent} from "react";
import ConfirmDialog from "./ConfirmDialog.tsx";
import {label_max, page_label_problem} from "../note_labels.ts";

type Props = {
    labels: string[];
    count: (label: string) => number;
    busy?: boolean;
    error?: string;
    onCreate: (name: string) => void | Promise<boolean>;
    onRename: (old: string, next: string) => void;
    onDelete: (name: string) => void;
    onBack: () => void;
};

// like Google Keep's "Edit labels": make, rename and delete labels; renaming or deleting changes every note that has it
function LabelsPage({labels, count, busy = false, error = "", onCreate, onRename, onDelete, onBack}: Props) {
    const [draft, setDraft] = useState("");
    const [problem, setProblem] = useState("");
    const [editing, setEditing] = useState("");
    const [rename, setRename] = useState("");
    const [rename_problem, setRenameProblem] = useState("");
    const [removing, setRemoving] = useState("");

    const create = async(e: FormEvent) => {
        e.preventDefault();
        const bad = page_label_problem(draft, labels);
        setProblem(bad);
        if (bad) return;
        // keep the typed name when saving failed, so it can be tried again
        const sent = draft;
        // a name typed while saving stays
        if (await onCreate(sent.trim()) !== false) setDraft((now) => (now === sent ? "" : now));
    };

    const save_rename = (e: FormEvent) => {
        e.preventDefault();
        const bad = page_label_problem(rename, labels, editing);
        setRenameProblem(bad);
        if (bad) return;
        if (rename.trim() !== editing) onRename(editing, rename.trim());
        setEditing("");
    };

    return (
        <section className="labels-page" aria-labelledby="labels-title">
            <button className="link small" type="button" onClick={onBack}>Back to notes</button>
            <h1 className="display" id="labels-title">Edit labels</h1>
            <p className="lead">Labels group your notes. Renaming or deleting a label changes every note that has it.</p>

            <form className="label-create" onSubmit={create}>
                <input aria-label="New label name" placeholder="Create new label" value={draft} maxLength={label_max * 2}
                    onChange={(e) => { setDraft(e.target.value); setProblem(""); }} disabled={busy}
                    aria-invalid={problem ? true : undefined} aria-describedby={problem ? "label-create-error" : undefined} />
                <button className="btn solid" type="submit" disabled={busy}>Create</button>
            </form>
            {problem && <p className="field-error" id="label-create-error">{problem}</p>}
            {error && <p className="error" role="alert">{error}</p>}

            {labels.length === 0
                ? <p className="empty">No labels yet. Create one above, or add one from a note.</p>
                : <ul className="label-rows" aria-label="Your labels">
                    {labels.map((l) => (
                        <li key={l} className="label-row">
                            {editing === l
                                ? <form className="label-rename" onSubmit={save_rename}>
                                    <input aria-label={`New name for ${l}`} value={rename} autoFocus disabled={busy}
                                        onChange={(e) => { setRename(e.target.value); setRenameProblem(""); }}
                                        aria-invalid={rename_problem ? true : undefined}
                                        aria-describedby={rename_problem ? "label-rename-error" : undefined} />
                                    <button className="link small" type="submit" disabled={busy}>Save</button>
                                    <button className="link small" type="button" onClick={() => setEditing("")}>Cancel</button>
                                    {rename_problem && <p className="field-error" id="label-rename-error">{rename_problem}</p>}
                                </form>
                                : <>
                                    <span className="label-name">{l}</span>
                                    <span className="meta">{count(l) === 1 ? "1 note" : `${count(l)} notes`}</span>
                                    <span className="label-row-actions">
                                        <button className="link small" type="button" disabled={busy} aria-label={`Rename ${l}`}
                                            onClick={() => { setEditing(l); setRename(l); setRenameProblem(""); }}>Rename</button>
                                        <button className="link small" type="button" disabled={busy} aria-label={`Delete ${l}`}
                                            onClick={() => setRemoving(l)}>Delete</button>
                                    </span>
                                </>}
                        </li>
                    ))}
                </ul>}

            <ConfirmDialog id="label-delete" open={!!removing} title="Delete this label?"
                message={`"${removing}" will be removed from ${count(removing) === 1 ? "1 note" : `${count(removing)} notes`}. The notes stay.`}
                confirmLabel="Delete" onCancel={() => setRemoving("")} onConfirm={() => { const l = removing; setRemoving(""); onDelete(l); }} />
        </section>
    );
}
export default LabelsPage;
