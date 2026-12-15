import {useEffect, useRef, useState} from "react";
import {api, error_message, error_status, type Note} from "../api";
import Editor from "./Editor.tsx";
import NoteList from "./NoteList.tsx";
import {read_error} from "../read_error";
import {open_note} from "../note_open";
import {delete_note} from "../note_delete";
import {order_notes, toggle_flag, with_flags, type FlagKey, type FlagsView} from "../note_flags";
import FlagButtons from "./FlagButtons.tsx";
import {is_rich, sanitize} from "../rich_text";
import {group_by_day, sort_notes, sort_options, type TimeSort} from "../note_time";
import NoteTimes from "./NoteTimes.tsx";
import DashboardNavbar, {note_count_label, type Destination} from "./DashboardNavbar.tsx";
import Profile from "./Profile.tsx";
import NoteTable from "./NoteTable.tsx";
import {search_notes} from "../search_notes";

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
    const [searchQuery, setSearchQuery] = useState("");
  const [notesLoaded, setNotesLoaded] = useState(false);
  const [viewing, setViewing] = useState<Note | null>(null);
  const [picked, setPicked] = useState<Note | null>(null);
  const [list_msg, setListMsg] = useState("");
  const [deleting, setDeleting] = useState("");
  const [flagging, setFlagging] = useState("");
  const [important_only, setImportantOnly] = useState(false);
  const [sort, setSort] = useState<TimeSort>("updated-desc");
  const [view, setView] = useState<"grid" | "table" | "timeline">("grid");
  const [profile, setProfile] = useState(false);
  const deletingRef = useRef(false);
  const open_id = useRef(0);

  const load_notes = async() => {
      const [list, flags] = await Promise.all([api.get<Note[]>("/api/notes"), api.get<FlagsView[]>("/api/notes/flags")]);
      return with_flags(list.data, flags.data);
  };

  useEffect(() => {
      document.title = "Dashboard · Quick Notes";
  }, []);

  useEffect(() => {
    const navigateFromHash = () => {
      if (window.location.hash === "#profile") {
        open_id.current++;
        setWriting(false);
        setViewing(null);
        setPicked(null);
        setProfile(true);
      } else if (window.location.hash === "#new-note") {
        open_id.current++;
        setProfile(false);
        setViewing(null);
        setPicked(null);
        setNotice("");
        setWriting(true);
      } else if (window.location.hash === "#notes") {
        open_id.current++;
        setProfile(false);
        setWriting(false);
        setViewing(null);
        setPicked(null);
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
            return load_notes().then((list) => { if (live) setNotes(list); });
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

  async function flag(note: Note, key: FlagKey) {
    if (flagging) return;
    setFlagging(note.id);
    setListMsg("");
    const mine = localStorage.getItem("token");
    try {
      const next = await toggle_flag(note, key, async(id, change) => (await api.patch<FlagsView>(`/api/notes/${id}/flags`, change)).data);
      const keep = (n: Note) => (n.id === next.id ? {...n, important: next.important} : n);
      setNotes((list) => list && list.map(keep));
      setViewing((v) => v && keep(v));
    }
    catch (err) {
      setListMsg(read_error(error_status(err), error_message(err), mine, onLogout));
    }
    finally {
      setFlagging("");
    }
  }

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
    setNotes((list) => {
      const old = list?.find((n) => n.id === note.id);
      return [{...old, ...note}, ...(list ?? []).filter((n) => n.id !== note.id)];
    });
    setWriting(false);
    setPicked(null);
    setViewing(null);
    setNotice(`Note "${note.title || "Untitled"}" saved`);
    if (msg) {
      setNotes(null);
      setMsg("");
      const mine = localStorage.getItem("token");
      void load_notes()
          .then((list) => {
              setNotes(list);
              setMsg("");
          })
          .catch((err) => {
              const error = read_error(error_status(err), error_message(err), mine, onLogout);
              setMsg(error || error_message(err));
          });
    }
  };

  const add = () => {
    open_id.current++;
      setNotice("");
    setViewing(null);
    setPicked(null);
    setWriting(true);
  };

  const navigate = (destination: Destination) => {
    open_id.current++;
    setNotice("");
    setProfile(destination === "profile");
    setViewing(null);
    setPicked(null);
    setWriting(destination === "new-note");
  };

  const loadNote = async(note: Note, show: (fullNote: Note) => void) => {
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
            show(fullNote);
            window.scrollTo({top: 0});
        },
        onExpired: onLogout,
        status: error_status,
        message: error_message,
        setError: (message) => { if (id === open_id.current) setMsg(message); },
    });
  };

  // the full note from GET /api/notes/:id has no flags, so keep the ones from the list
  // view and edit never show at once: opening one closes the other
  const open = (note: Note) => loadNote(note, (fullNote) => { setPicked(null); setViewing({...note, ...fullNote}); });
  const edit = (note: Note) => loadNote(note, (fullNote) => { setViewing(null); setPicked({...note, ...fullNote}); });

  const close = () => {
    open_id.current++;
      setWriting(false);
    setPicked(null);
    setViewing(null);
  };

  // search, then the chosen order, then the Important only filter
  const visibleNotes = notes === null ? null : order_notes(sort_notes(search_notes(notes, searchQuery, "newest"), sort), important_only);
  const emptyText = searchQuery.trim() ? "No notes match your search." : important_only ? "No important notes yet. Star a note to see it here." : undefined;
  const listProps = {msg, listMsg: list_msg, deleting, onOpen: open, onEdit: edit, onDelete: remove, onFlag: flag, flagging};
  const timeline = group_by_day(visibleNotes ?? [], sort);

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
        {writing || picked ? (
          <Editor key={picked?.id ?? "new"} note={picked ?? undefined} onSave={saved} onCancel={close} onExpired={onLogout} />
        ) : viewing ? (
          <section aria-label="note view">
            <div className="card-links">
              <button className="link small" type="button" onClick={close}>Back</button>
              <button className="link small" type="button" onClick={() => edit(viewing)}
                aria-label={`Edit ${viewing.title || "Untitled"}`}>Edit</button>
            </div>
            <div className="view-head">
              <h1 className="display">{viewing.title || "Untitled"}</h1>
              <FlagButtons note={viewing} busy={flagging === viewing.id} onFlag={flag} />
            </div>
            <NoteTimes note={viewing} />
            {list_msg && <p className="error" role="alert">{list_msg}</p>}
            {is_rich(viewing.content)
              // sanitize keeps only our own formatting tags, so this cannot add scripts or links
              ? <div className="card-text rich-view" dangerouslySetInnerHTML={{__html: sanitize(viewing.content)}} />
              : <p className="card-text">{viewing.content}</p>}
          </section>
        ) : profile && user ? (
          <Profile user={user} notes={notes ?? []} onBack={() => navigate("notes")} onLogout={() => { void logout(); }} />
        ) : (
          <>
            <div className="toolbar-row">
              <div>
                <div className="dashboard-heading">
                  <h1 className="display">{user ? `Welcome, ${user.name}` : "Welcome"}</h1>
                  {user && <span className="note-count" aria-live="polite">{note_count_label(notes?.length ?? 0)}</span>}
                </div>
                  {!user && !msg && <p className="lead" role="status">Checking your session...</p>}
                {user && <p className="lead">Sorted by {sort_options.find((o) => o.value === sort)?.label.toLowerCase()}.</p>}
              </div>
                {user && <button className="btn solid" type="button" disabled={!notesLoaded} onClick={add}>Add Note</button>}
            </div>
              {msg && !user && <p className="error" role="alert">{msg}</p>}
            {notice && <p className="notice" role="status">{notice}</p>}
              {user && notesLoaded && notes && notes.length > 0 && (
                <div className="filters" role="group" aria-label="Filter notes">
                  <button className="chip" type="button" aria-pressed={important_only} onClick={() => setImportantOnly(!important_only)}>Important only</button>
                  <label className="sort-select">
                    <span className="label">Sort</span>
                    <select value={sort} onChange={(e) => setSort(e.target.value as TimeSort)}>
                      {sort_options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </label>
                </div>
              )}
              {user && notesLoaded && notes && notes.length > 0 && (
                <div className="list-bar">
                  <div className="view-switch" role="group" aria-label="View">
                    <button className="chip" type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")}>Grid</button>
                    <button className="chip" type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>Table</button>
                    <button className="chip" type="button" aria-pressed={view === "timeline"} onClick={() => setView("timeline")}>Timeline</button>
                  </div>
                </div>
              )}
              {user && (view === "grid" || !visibleNotes || visibleNotes.length === 0) && <NoteList notes={visibleNotes} {...listProps} emptyText={emptyText} />}
              {user && view === "table" && visibleNotes && visibleNotes.length > 0 && (
                <>
                  {msg && <p className="error" role="alert">{msg}</p>}
                  {list_msg && <p className="error" role="alert">{list_msg}</p>}
                  <NoteTable notes={visibleNotes} deleting={deleting} flagging={flagging} onOpen={open} onEdit={edit} onDelete={remove} onFlag={flag} />
                </>
              )}
              {user && view === "timeline" && visibleNotes && visibleNotes.length > 0 && timeline.map((g, i) => (
                <section className="day-group" key={g.label} aria-label={g.label}>
                  <h2 className="day-label">{g.label}</h2>
                  {/* errors show once, above the first day */}
                  <NoteList notes={g.notes} {...listProps} msg={i === 0 ? msg : ""} listMsg={i === 0 ? list_msg : ""} />
                </section>
              ))}
          </>
        )}
      </main>
    </div>
  );
}
export default Dashboard;
