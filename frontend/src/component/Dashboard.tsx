import {useEffect, useReducer, useRef, useState} from "react";
import {api, error_message, error_status, type Note} from "../api";
import Editor from "./Editor.tsx";
import NoteList from "./NoteList.tsx";
import {read_error} from "../read_error";
import {open_note} from "../note_open";
import {delete_note} from "../note_delete";
import DashboardNavbar, {note_count_label} from "./DashboardNavbar.tsx";
import {search_notes} from "../search_notes";
import {note_screen_reducer} from "../note_screen";

type User = {id: string; name: string; email: string};

type Props = {
    onLogout: (old: string | null) => void;
};

function Dashboard({onLogout}: Props) {
    const [user, setUser] = useState<User | null>(null);
  const [msg, setMsg] = useState("");
  const [notice, setNotice] = useState("");
    const [notes, setNotes] = useState<Note[] | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
  const [notesLoaded, setNotesLoaded] = useState(false);
    const [screen, dispatchScreen] = useReducer(note_screen_reducer, {type: "list"});
  const [list_msg, setListMsg] = useState("");
  const [deleting, setDeleting] = useState("");
  const deletingRef = useRef(false);
  const open_id = useRef(0);

  useEffect(() => {
      document.title = "Dashboard · Quick Notes";
  }, []);

  useEffect(() => {
    const navigateFromHash = () => {
      if (window.location.hash === "#new-note") {
        open_id.current++;
        setNotice("");
        dispatchScreen({type: "new"});
      } else if (window.location.hash === "#notes") {
        open_id.current++;
        dispatchScreen({type: "list"});
      }
    };
    window.addEventListener("hashchange", navigateFromHash);
    navigateFromHash();
    return () => window.removeEventListener("hashchange", navigateFromHash);
  }, []);

  useEffect(() => {
      let live = true;
      const mine = localStorage.getItem("token");
    api.get<User>("/api/me")
        .then((res) => {
            if (!live) return;
          setUser(res.data);
            return api.get<Note[]>("/api/notes").then((list) => { if (live) setNotes(list.data); });
        })
      .catch((err) => {
          if (!live) return;
          const error = read_error(error_status(err), error_message(err), mine, onLogout);
          if (error) setMsg(error);
      })
      .finally(() => {
          if (live) setNotesLoaded(true);
      });
      return () => { live = false; };
  }, [onLogout]);

  async function logout() {
      const mine = localStorage.getItem("token");
      try {
        await api.post("/api/logout");
      }
    catch {
    }
      onLogout(mine);
  }

  const drop = (id: string) => setNotes((list) => (list ?? []).filter((n) => n.id !== id));

  async function remove(note: Note) {
    if (deleting || !window.confirm(`Remove "${note.title || "Untitled"}"? This cannot be undone.`)) return;
    setMsg("");
    setListMsg("");
    const mine = localStorage.getItem("token");
    const result = await delete_note({
        id: note.id,
        token: mine,
        successMessage: `Note "${note.title || "Untitled"}" removed`,
        inFlight: deletingRef,
        request: async() => { await api.delete(`/api/notes/${note.id}`); },
        onRemove: () => drop(note.id),
        onExpired: onLogout,
        status: error_status,
        message: error_message,
        setError: setListMsg,
        setNotice,
        setDeleting,
    });
    if (result === "not-found") setNotice("This note was already deleted.");
  }

  const saved = (note: Note) => {
    setNotes((list) => [note, ...(list ?? []).filter((n) => n.id !== note.id)]);
    dispatchScreen({type: "saved"});
    setNotice(`Note "${note.title || "Untitled"}" saved`);
    if (msg) {
      setNotes(null);
      setMsg("");
      const mine = localStorage.getItem("token");
      void api.get<Note[]>("/api/notes")
          .then((list) => {
              setNotes(list.data);
              setMsg("");
          })
          .catch((err) => {
              const error = read_error(error_status(err), error_message(err), mine, onLogout);
              setMsg(error || error_message(err));
          });
      return;
    }
  };

  const add = () => {
    open_id.current++;
      setNotice("");
    dispatchScreen({type: "new"});
  };

  const navigate = (destination: "notes" | "new-note") => {
    open_id.current++;
    setNotice("");
    dispatchScreen({type: destination === "new-note" ? "new" : "list"});
  };

  const loadNote = async(note: Note, mode: "view" | "edit") => {
    const id = ++open_id.current;
    setNotice("");
    setMsg("");
    const mine = localStorage.getItem("token");
    await open_note({
        token: mine,
        request: async() => (await api.get<Note>(`/api/notes/${note.id}`)).data,
        onOpen: (fullNote) => {
            if (id !== open_id.current) return;
            setNotice("");
            dispatchScreen(mode === "view" ? {type: "open", note: fullNote} : {type: "edit", note: fullNote});
            window.scrollTo({top: 0});
        },
        onExpired: onLogout,
        status: error_status,
        message: error_message,
        setError: (message) => { if (id === open_id.current) setMsg(message); },
    });
    if (id !== open_id.current) return;
  };

  const open = (note: Note) => { void loadNote(note, "view"); };
  const edit = (note: Note) => { void loadNote(note, "edit"); };

  const back = () => {
    open_id.current++;
      dispatchScreen({type: "back"});
  };

  const visibleNotes = notes === null ? null : search_notes(notes, searchQuery, "newest");

  return (
    <div className="dash">
      <DashboardNavbar
        userName={user?.name ?? ""}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNavigate={navigate}
        onLogout={() => { void logout(); }}
      />

      <main className="dash-main">
        {screen.type === "new" || screen.type === "edit" ? (
          <Editor
            key={screen.type === "edit" ? screen.note.id : "new"}
            note={screen.type === "edit" ? screen.note : undefined}
            onSave={saved}
            onCancel={back}
            onExpired={onLogout}
          />
        ) : screen.type === "view" ? (
          <section aria-label="note view">
            <div className="actions">
              <button className="link small" type="button" onClick={back}>Back</button>
              <button className="link small" type="button" onClick={() => edit(screen.note)}
                aria-label={`Edit ${screen.note.title || "Untitled"}`}>Edit</button>
            </div>
            <h1 className="display">{screen.note.title || "Untitled"}</h1>
            <p className="card-text">{screen.note.content}</p>
          </section>
        ) : (
          <>
            <div className="toolbar-row">
              <div>
                <div className="dashboard-heading">
                  <h1 className="display">{user ? `Welcome, ${user.name}` : "Welcome"}</h1>
                  {user && <span className="note-count" aria-live="polite">{note_count_label(notes?.length ?? 0)}</span>}
                </div>
                  {!user && !msg && <p className="lead" role="status">Checking your session...</p>}
                {user && <p className="lead">Your notes, newest first.</p>}
              </div>
                {user && <button className="btn solid" type="button" disabled={!notesLoaded} onClick={add}>Add Note</button>}
            </div>
              {msg && !user && <p className="error" role="alert">{msg}</p>}
            {notice && <p className="notice" role="status">{notice}</p>}
              {user && <NoteList notes={visibleNotes} searchQuery={searchQuery} msg={msg} listMsg={list_msg} deleting={deleting} onOpen={open} onEdit={edit} onDelete={remove} />}
          </>
        )}
      </main>
    </div>
  );
}
export default Dashboard;
