import {useEffect, useRef, useState} from "react";
import type {Note} from "../api";
import {download_notes, export_formats, type ExportFormat} from "../note_file.ts";

type Props = {
    what: string; // e.g. "Groceries", shown in the message
    notes: Note[];
    fileName: string;
    onClose: () => void;
};

// asks for the file type; Escape or Cancel closes it
function ExportDialog({what, notes, fileName, onClose}: Props) {
    const box = useRef<HTMLDialogElement>(null);
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState("");

    useEffect(() => {
        const d = box.current;
        d?.showModal();
        return () => d?.close(); // gives focus back to the export button
    }, []);

    const save = async(format: ExportFormat) => {
        setBusy(true);
        setProblem("");
        try {
            await download_notes(notes, format, fileName);
            onClose();
        }
        catch {
            setProblem("The file could not be made. Check your connection and try again.");
            setBusy(false);
        }
    };

    return (
        <dialog ref={box} className="confirm-dialog" aria-labelledby="export-title" aria-describedby="export-message"
            onCancel={(e) => { e.preventDefault(); onClose(); }}>
            <h2 id="export-title" className="confirm-title">Export as</h2>
            <p id="export-message" className="confirm-message">{what}</p>
            <div className="export-choices">
                {export_formats.map((f) => (
                    <button key={f.value} className="btn export-choice" type="button" disabled={busy} onClick={() => { void save(f.value); }}>
                        {f.label}<small>{f.hint}</small>
                    </button>
                ))}
            </div>
            {problem && <p className="error" role="alert">{problem}</p>}
            <div className="confirm-actions">
                <button className="btn" type="button" onClick={onClose}>Cancel</button>
            </div>
        </dialog>
    );
}
export default ExportDialog;
