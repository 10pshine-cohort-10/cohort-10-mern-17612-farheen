import {useEffect, useState} from "react";
import {api, error_message, error_status, type Note} from "../api";
import Logo from "./Logo.tsx";
import Editor from "./Editor.tsx";
import NoteList from "./NoteList.tsx";
import {read_error} from "../read_error";

type User = {id: string; name: string; email: string};

type Props = {
    onLogout: (old: string | null) => void;
};

function Dashboard({onLogout}: Props) {
    const [user, setUser] = useState<User | null>(null);
  const [msg, setMsg] = useState("");
    const [writing, setWriting] = useState(false);
  const [notice, setNotice] = useState("");
    const [notes, setNotes] = useState<Note[] | null>(null);
  const [notesLoaded, setNotesLoaded] = useState(false);
  const [viewing, setViewing] = useState<Note | null>(null);

  useEffect(() => {
      document.title = "Dashboard · Quick Notes";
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

  const saved = (note: Note) => {
    setWriting(false);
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
    setNotes((list) => [note, ...(list ?? [])]);
  };

  const add = () => {
      setNotice("");
    setWriting(true);
  };

  return (
    <div className="dash">
      <header className="topbar">
        <Logo height={32} />
        <div className="topbar-user">
            {user && <span className="who" title={user.email}>{user.name}</span>}
          <button className="btn" type="button" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="dash-main">
        {writing ? (
          <Editor onSave={saved} onCancel={() => setWriting(false)} onExpired={onLogout} />
        ) : viewing ? (
          <section aria-label="note view">
            <button className="link small" type="button" onClick={() => setViewing(null)}>Back</button>
            <h1 className="display">{viewing.title || "Untitled"}</h1>
            <p className="card-text">{viewing.content}</p>
          </section>
        ) : (
          <>
            <div className="toolbar-row">
              <div>
                <h1 className="display">{user ? `Welcome, ${user.name}` : "Welcome"}</h1>
                  {!user && !msg && <p className="lead" role="status">Checking your session...</p>}
                {user && <p className="lead">Your notes, newest first.</p>}
              </div>
                {user && <button className="btn solid" type="button" disabled={!notesLoaded} onClick={add}>Add Note</button>}
            </div>
              {msg && !user && <p className="error" role="alert">{msg}</p>}
            {notice && <p className="notice" role="status">{notice}</p>}
              {user && <NoteList notes={notes} msg={msg} onOpen={setViewing} />}
          </>
        )}
      </main>
    </div>
  );
}
export default Dashboard;
