import {useState, type FormEvent} from "react";
import {api, error_message, error_status, type Note} from "../api";
import {check_note} from "../validate.ts";

type Props = {
    onSave: (note: Note) => void;
  onCancel: () => void;
    onExpired: (old: string | null) => void;
};

function Editor({onSave, onCancel, onExpired}: Props) {
    const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
    const [tried, setTried] = useState(false);
  const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);

  const error = check_note(title, body);
    const shown = tried ? error : "";

  async function save(e: FormEvent) {
      e.preventDefault();
    setTried(true);
      if (error || busy) return;
      setBusy(true);
    const mine = localStorage.getItem("token");
      try {
        const res = await api.post<Note>("/api/notes", {title, content: body});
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
    <form className="editor" aria-label="note editor" noValidate onSubmit={save}>
        <button className="link small" type="button" disabled={busy} onClick={onCancel}>Back</button>

      <input className="title-input" aria-label="Note title" placeholder="Untitled" readOnly={busy}
        value={title} onChange={(e) => { setMsg(""); setTitle(e.target.value); }}
        aria-invalid={shown ? true : undefined} aria-describedby={shown ? "note-error" : undefined} />
      <textarea className="body-input" aria-label="Note text" placeholder="Start writing..." rows={12} readOnly={busy}
        value={body} onChange={(e) => { setMsg(""); setBody(e.target.value); }}
        aria-invalid={shown ? true : undefined} aria-describedby={shown ? "note-error" : undefined} />
        <p className="field-error" id="note-error">{shown}</p>

        {msg && <p className="error" role="alert">{msg}</p>}

      <div className="actions">
          <button className="btn solid" type="submit" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
        <button className="btn" type="button" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
export default Editor;
