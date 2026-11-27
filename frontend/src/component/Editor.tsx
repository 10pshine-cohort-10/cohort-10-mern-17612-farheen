import {useState, type FormEvent} from "react";
import {api, error_message, error_status, type Note} from "../api";
import {check_note} from "../validate.ts";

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
        const data = {title, content: body};
      const res = note
          ? await api.put<Note>(`/api/notes/${note.id}`, data)
        : await api.post<Note>("/api/notes", data);
      onSave(res.data);
    }
      catch (err) {
        if (error_status(err) === 401) return onExpired(mine);
      setMsg(error_message(err));
    }
      finally {
        setBusy(false);
    }
  }

  return (
    <form className="editor" aria-label={note ? "edit note" : "new note"} noValidate onSubmit={save}>
        <button className="link small" type="button" onClick={onCancel}>Back</button>

      <input className="title-input" aria-label="Note title" placeholder="Untitled" maxLength={200}
        value={title} onChange={(e) => setTitle(e.target.value)}
        aria-invalid={shown ? true : undefined} aria-describedby={shown ? "note-error" : undefined} />
      <textarea className="body-input" aria-label="Note text" placeholder="Start writing..." rows={12}
        value={body} onChange={(e) => setBody(e.target.value)}
        aria-invalid={shown ? true : undefined} aria-describedby={shown ? "note-error" : undefined} />
        <p className="field-error" id="note-error">{shown}</p>

        {msg && <p className="error" role="alert">{msg}</p>}

      <div className="actions">
          <button className="btn solid" type="submit" disabled={busy}>
            {busy ? "Saving..." : note ? "Save changes" : "Save"}
          </button>
        <button className="btn" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
export default Editor;
