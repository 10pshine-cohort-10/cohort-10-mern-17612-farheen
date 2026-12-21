import {useState, type ChangeEvent} from "react";
import {import_types} from "../note_file.ts";

type Props = {onImport: (file: File) => Promise<void>};

function ImportButton({onImport}: Props) {
    const [busy, setBusy] = useState(false);

    const pick_file = async(e: ChangeEvent<HTMLInputElement>) => {
        const input = e.target;
        const file = input.files?.[0];
        if (!file) return;
        setBusy(true);
        await onImport(file);
        input.value = ""; // so the same file can be chosen again
        setBusy(false);
    };

    return (
        <label className="btn import-btn">
            {busy ? "Importing..." : "Import notes"}
            <input type="file" accept={import_types} aria-describedby="import-types" disabled={busy} onChange={(e) => { void pick_file(e); }} />
        </label>
    );
}
export default ImportButton;
