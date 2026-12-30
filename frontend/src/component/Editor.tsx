import {useState, type FormEvent} from "react";
import {api, error_message, error_status, type Note} from "../api";
import {check_note} from "../validate.ts";
import {submit_note} from "../note_submit.ts";
import EditorActions, {EditorNotice} from "./EditorActions.tsx";

type Props = {
    note?: Note;
    onSave: (note: Note) => void;
    onCancel: () => void;
    onExpired: (old: string | null) => void;
};

function Editor({note, onSave, onCancel, onExpired}: Props) {
    const [title, setTitle] = useState(note?.title ?? "");
    const [body, setBody] = useState(note?.content ?? "");
    const [tried, setTried] = useState(false);
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);

    const error = check_note(title, body);
    const shown = tried ? error : "";

    async function save(e: FormEvent) {
      e.preventDefault();
    setTried(true);
      if (error || busy) return;
    setMsg("");
      setBusy(true);
    const mine = localStorage.getItem("token");
      try {
        const result = await submit_note({
            note,
            title,
            content: body,
            token: mine,
            request: async (target, title, content) => {
                const data = {title, content};
                const res = target
                    ? await api.put<Note>(`/api/notes/${target.id}`, data)
                    : await api.post<Note>("/api/notes", data);
                return res.data;
            },
            onSave,
            onExpired,
            status: error_status,
            message: error_message,
        });
        if (result.kind === "error") setMsg(result.message);
    }
      finally {
        setBusy(false);
    }
    }

    return (
        <form className="editor" aria-label={note ? "edit note" : "new note"} noValidate onSubmit={save}>
        <EditorActions busy={busy} isEditing={!!note} onCancel={onCancel} />

        <input className="title-input" aria-label="Note title" placeholder="Untitled"
            value={title} onChange={(e) => { setMsg(""); setTitle(e.target.value); }} readOnly={busy}
            aria-invalid={shown ? true : undefined} aria-describedby={shown ? "note-error" : undefined} />
        <textarea className="body-input" aria-label="Note text" placeholder="Start writing..." rows={12}
            value={body} onChange={(e) => { setMsg(""); setBody(e.target.value); }} readOnly={busy}
            aria-invalid={shown ? true : undefined} aria-describedby={shown ? "note-error" : undefined} />
        <p className="field-error" id="note-error">{shown}</p>

        <EditorNotice message={msg} />
        </form>
    );
}
export default Editor;