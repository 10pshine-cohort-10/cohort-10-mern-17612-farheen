import {useEffect, useRef, useState} from "react";
import {api, error_message, error_status, type Note} from "../api";
import Editor from "./Editor.tsx";
import NoteList from "./NoteList.tsx";
import {read_error} from "../read_error";
import {open_note} from "../note_open";
import {delete_note} from "../note_delete";
import {order_notes, toggle_flag, with_flags, type FlagKey, type FlagsView} from "../note_flags";
import FlagButtons from "./FlagButtons.tsx";
import {color_class, with_colors, type CardColor, type ColorView} from "../note_colors";
import {archive_filter, with_archived, type ArchiveView} from "../note_archive";
import {label_counts, label_filter, merge_labels, rename_in, with_labels, type LabelsView} from "../note_labels";
import {title_class, with_title_styles, type TitleStyleView} from "../note_title_style";
import {is_rich, sanitize} from "../rich_text";
import {group_by_day, sort_notes, sort_options, type TimeSort} from "../note_time";
import NoteTimes from "./NoteTimes.tsx";
import DashboardNavbar, {note_count_label, type Destination} from "./DashboardNavbar.tsx";
import Profile from "./Profile.tsx";
import NoteTable from "./NoteTable.tsx";
import ConfirmDialog from "./ConfirmDialog.tsx";
import ExportDialog from "./ExportDialog.tsx";
import LabelsPage from "./LabelsPage.tsx";
import ImportButton from "./ImportButton.tsx";
import {empty_text, search_notes} from "../search_notes";
import Sidebar, {type SidebarItem} from "./Sidebar.tsx";
import {read_collapsed, save_collapsed} from "../sidebar_state";
import {watch_notes} from "../realtime";
import {all_notes_name, import_message, note_file_name, read_notes_file, type ImportResult} from "../note_file";

type User = {id: string; name: string; email: string};

type Props = {
    onLogout: (old: string | null, message?: string) => void;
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
  const [show_archived, setShowArchived] = useState(false);
  const [label, setLabel] = useState("");
  const [labels_page, setLabelsPage] = useState(false);
  const [user_labels, setUserLabels] = useState<string[]>([]);
  const [labels_msg, setLabelsMsg] = useState("");
  const [labels_busy, setLabelsBusy] = useState(false);
  const [confirming, setConfirming] = useState<Note | null>(null);
  const [exporting, setExporting] = useState<{what: string; notes: Note[]; fileName: string} | null>(null);
  const export_note = (n: Note) => setExporting({what: n.title || "Untitled", notes: [n], fileName: note_file_name(n.title)});
  const [collapsed, setCollapsed] = useState(() => read_collapsed());
  const deletingRef = useRef(false);
  const open_id = useRef(0);

  const load_notes = async() => {
      // the Labels page's own list loads beside the notes; a failure there must not hide the notes
      void api.get<{labels: string[]}>("/api/labels").then((res) => setUserLabels(res.data.labels)).catch(() => {});
      const [list, flags, colors, archived, labels, title_styles] = await Promise.all([
          api.get<Note[]>("/api/notes"), api.get<FlagsView[]>("/api/notes/flags"), api.get<ColorView[]>("/api/notes/colors"),
          api.get<ArchiveView[]>("/api/notes/archived"), api.get<LabelsView[]>("/api/notes/labels"),
          api.get<TitleStyleView[]>("/api/notes/title-styles"),
      ]);
      return with_title_styles(with_labels(with_archived(with_colors(with_flags(list.data, flags.data), colors.data), archived.data), labels.data),
          title_styles.data);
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
        setLabelsPage(false);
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
        setLabelsPage(false);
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

  // live updates: a change in another tab or device shows here without a reload
  useEffect(() => watch_notes(() => {
      const mine = localStorage.getItem("token");
      load_notes()
          .then((list) => {
              setNotes(list);
              setMsg("");
              setViewing((v) => v && (list.find((n) => n.id === v.id) ?? null));
          })
          // the notes on screen are still good; only an ended session matters here
          .catch((err) => { read_error(error_status(err), error_message(err), mine, onLogout); });
  }), [onLogout]);

  async function import_file(file: File) {
    setNotice("");
    setListMsg("");
    const mine = localStorage.getItem("token");
    try {
      const read = await read_notes_file(file);
      if ("problem" in read) return setListMsg(read.problem);
      // many notes take longer to save than one
      const result = (await api.post<ImportResult>("/api/notes/import", read, {timeout: 60000})).data;
      setNotes(await load_notes());
      (result.imported ? setNotice : setListMsg)(import_message(result));
    }
    catch (err) {
      setListMsg(read_error(error_status(err), error_message(err), mine, onLogout));
    }
  }

  // archives or restores a note; it then leaves the current list for the other one
  // saves the note's labels, then shows the labels the server kept
  async function tag(note: Note, next: string[]) {
    if (flagging) return;
    setFlagging(note.id);
    setListMsg("");
    const mine = localStorage.getItem("token");
    try {
      const saved = (await api.patch<LabelsView>(`/api/notes/${note.id}/labels`, {labels: next})).data;
      const keep = (n: Note) => (n.id === saved.id ? {...n, labels: saved.labels} : n);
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

  async function shelve(note: Note) {
    if (flagging) return;
    setFlagging(note.id);
    setListMsg("");
    const mine = localStorage.getItem("token");
    try {
      const saved = (await api.patch<ArchiveView>(`/api/notes/${note.id}/archive`, {archived: !note.archived})).data;
      const keep = (n: Note) => (n.id === saved.id ? {...n, archived: saved.archived} : n);
      setNotes((list) => list && list.map(keep));
      setViewing((v) => v && keep(v));
      const name = note.title || "Untitled";
      setNotice(saved.archived ? `Note "${name}" archived. Find it under Archive.` : `Note "${name}" restored to your notes.`);
    }
    catch (err) {
      setListMsg(read_error(error_status(err), error_message(err), mine, onLogout));
    }
    finally {
      setFlagging("");
    }
  }

  // saves the card color, then shows the color the server saved
  async function paint(note: Note, color: CardColor) {
    if (flagging) return;
    setFlagging(note.id);
    setListMsg("");
    const mine = localStorage.getItem("token");
    try {
      const saved = (await api.patch<ColorView>(`/api/notes/${note.id}/color`, {color})).data;
      const keep = (n: Note) => (n.id === saved.id ? {...n, color: saved.color} : n);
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
      onLogout(mine, "");
  }

  const drop = (id: string) => setNotes((list) => (list ?? []).filter((n) => n.id !== id));

  // Remove asks first, in the app's own dialog
  const remove = (note: Note) => {
    if (!deleting) setConfirming(note);
  };

  async function remove_now(note: Note) {
    setConfirming(null);
    if (deleting) return;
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

  const saved = (note: Note, problem = "") => {
    setNotes((list) => {
      const old = list?.find((n) => n.id === note.id);
      return [{...old, ...note}, ...(list ?? []).filter((n) => n.id !== note.id)];
    });
    setWriting(false);
    setPicked(null);
    setViewing(null);
    setNotice(problem ? "" : `Note "${note.title || "Untitled"}" saved`);
    setListMsg(problem);
    if (msg) {
      setNotes(null);
      setMsg("");
      setNotesLoaded(false); // no Add Note until this list is back, or it could hide a note saved meanwhile
      const mine = localStorage.getItem("token");
      void load_notes()
          .then((list) => {
              setNotes(list);
              setMsg("");
          })
          .catch((err) => {
              const error = read_error(error_status(err), error_message(err), mine, onLogout);
              setMsg(error || error_message(err));
          })
          .finally(() => setNotesLoaded(true));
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
    setLabelsPage(false);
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

  // archived notes only in Archive, then search, the chosen order and the Important only filter
  const labels_in_use = merge_labels(user_labels, notes ?? []);
  // a label that is no longer on any note stops filtering
  const active_label = labels_in_use.find((l) => l.toLowerCase() === label.toLowerCase()) ?? "";
  const visibleNotes = notes === null ? null
    : order_notes(sort_notes(search_notes(label_filter(archive_filter(notes, show_archived), active_label), searchQuery, "newest"), sort), important_only);
  const emptyText = empty_text(searchQuery, important_only)
    ?? (active_label ? `No notes with the label "${active_label}".` : show_archived ? "No archived notes. Archive a note to keep it out of your list." : undefined);
  const listProps = {msg, listMsg: list_msg, deleting, onOpen: open, onEdit: edit, onDelete: remove, onFlag: flag, onColor: paint, onArchive: shelve, onLabels: tag, onExport: export_note, allLabels: labels_in_use, flagging};
  const timeline = group_by_day(visibleNotes ?? [], sort);
  const active: SidebarItem = labels_page ? "labels" : show_archived ? "archive" : view === "timeline" ? "timeline" : important_only ? "important" : "all";
  // a sidebar item always goes back to the notes, closing an open note or the editor
  const pick = (item: SidebarItem) => {
    close();
    setProfile(false);
    setLabelsPage(item === "labels");
    if (item === "labels") return;
    // All notes and Important keep the Table view if it is chosen; Timeline switches to it
    setView((v) => (item === "timeline" ? "timeline" : v === "timeline" ? "grid" : v));
    setImportantOnly(item === "important");
    setShowArchived(item === "archive");
  };

  // the logo: back to All notes with nothing filtered
  const home = () => {
    pick("all");
    setLabel("");
    setSearchQuery("");
  };

  // Labels page: save the kept list, then change every note that has a renamed or deleted label
  // starts from the server's list, not ours: ours may have failed to load, and saving it would drop labels no note uses
  const save_user_labels = async(edit: (all: string[]) => string[]) => {
    const kept = (await api.get<{labels: string[]}>("/api/labels")).data.labels;
    setUserLabels((await api.put<{labels: string[]}>("/api/labels", {labels: edit(merge_labels(kept, notes ?? []))})).data.labels);
  };

  async function change_labels(work: () => Promise<void>) {
    setLabelsBusy(true);
    setLabelsMsg("");
    const mine = localStorage.getItem("token");
    try {
      await work();
      return true;
    }
    catch (err) {
      setLabelsMsg(read_error(error_status(err), error_message(err), mine, onLogout));
      return false;
    }
    finally {
      setLabelsBusy(false);
    }
  }

  const relabel_notes = async(old: string, next: string) => {
    // shortcut: one request per note that has the label, fine for a personal list; a bulk route would scale better
    for (const n of notes ?? []) {
      if (!(n.labels ?? []).some((l) => l.toLowerCase() === old.toLowerCase())) continue;
      const saved = (await api.patch<LabelsView>(`/api/notes/${n.id}/labels`, {labels: rename_in(n.labels ?? [], old, next)})).data;
      setNotes((list) => list && list.map((x) => (x.id === saved.id ? {...x, labels: saved.labels} : x)));
    }
  };

  const create_label = (name: string) => change_labels(() => save_user_labels((all) => [...all, name]));
  const rename_label = (old: string, next: string) => change_labels(async() => {
    await save_user_labels((all) => all.map((l) => (l === old ? next : l)));
    await relabel_notes(old, next);
    if (label.toLowerCase() === old.toLowerCase()) setLabel(next);
  });
  const delete_label = (name: string) => change_labels(async() => {
    await save_user_labels((all) => all.filter((l) => l !== name));
    await relabel_notes(name, "");
  });

  return (
    <div className="dash">
      <DashboardNavbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        sort={sort}
        onSort={setSort}
        importantOnly={important_only}
        onImportantOnly={setImportantOnly}
        labels={labels_in_use}
        label={active_label}
        onLabel={setLabel}
        onHome={home}
      />

      <div className="dash-body">
      <Sidebar active={active} onSelect={pick} sort={sort} onSort={setSort} collapsed={collapsed}
        userName={user?.name ?? ""} onLogout={() => { void logout(); }} onProfile={() => navigate("profile")}
        onToggle={() => { save_collapsed(!collapsed); setCollapsed(!collapsed); }} />
      <main className="dash-main">
        {writing || picked ? (
          <Editor key={picked?.id ?? "new"} note={picked ?? undefined} allLabels={labels_in_use} onSave={saved} onCancel={close} onExpired={onLogout} />
        ) : viewing ? (
          <section aria-label="note view" className={`note-view ${color_class(viewing.color)}`.trim()}>
            <div className="card-links">
              <button className="link small" type="button" onClick={close}>Back</button>
              <button className="link small" type="button" onClick={() => edit(viewing)}
                aria-label={`Edit ${viewing.title || "Untitled"}`}>Edit</button>
            </div>
            <div className="view-head">
              <h1 className={`display ${title_class(viewing)}`}>{viewing.title || "Untitled"}</h1>
              <FlagButtons note={viewing} busy={flagging === viewing.id} onFlag={flag} onColor={paint} onArchive={shelve}
                onLabels={tag} onExport={export_note} allLabels={labels_in_use} />
            </div>
            <NoteTimes note={viewing} />
            {msg && <p className="error" role="alert">{msg}</p>}
            {list_msg && <p className="error" role="alert">{list_msg}</p>}
            {is_rich(viewing.content)
              // sanitize keeps only our own formatting tags, so this cannot add scripts or links
              ? <div className="card-text rich-view" dangerouslySetInnerHTML={{__html: sanitize(viewing.content)}} />
              : <p className="card-text">{viewing.content}</p>}
          </section>
        ) : labels_page && user ? (
          <LabelsPage labels={labels_in_use} count={label_counts(notes ?? [])} busy={labels_busy} error={labels_msg}
            onCreate={create_label} onRename={rename_label} onDelete={delete_label} onBack={() => pick("all")} />
        ) : profile && user ? (
          <Profile user={user} notes={notes ?? []} onBack={() => navigate("notes")} onLogout={() => { void logout(); }}
            onExport={() => setExporting({what: `All notes (${notes?.length ?? 0})`, notes: notes ?? [], fileName: all_notes_name()})} />
        ) : (
          <>
            <div className="toolbar-row">
              <div>
                <div className="dashboard-heading">
                  <h1 className="display">{user ? `Welcome, ${user.name}` : "Welcome"}</h1>
                  {user && <span className="note-count" aria-live="polite">{note_count_label(archive_filter(notes ?? [], show_archived).length)}</span>}
                </div>
                  {!user && !msg && <p className="lead" role="status">Checking your session...</p>}
                {user && <p className="lead">Sorted by {sort_options.find((o) => o.value === sort)?.label.toLowerCase()}.</p>}
              </div>
                {user && <div className="toolbar-actions">
                  {notesLoaded && <ImportButton onImport={import_file} />}
                  <button className="btn solid" type="button" disabled={!notesLoaded} onClick={add}>Add Note</button>
                  {notesLoaded && <p className="import-types" id="import-types">You can import Word (.docx), text (.txt) and JSON (.json) files.</p>}
                </div>}
            </div>
              {msg && !user && <p className="error" role="alert">{msg}</p>}
            {notice && <p className="notice" role="status">{notice}</p>}
              {user && notesLoaded && notes && notes.length > 0 && (
                <div className="list-bar">
                  <div className="view-switch" role="group" aria-label="View">
                    <button className="chip" type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")}>Grid</button>
                    <button className="chip" type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>Table</button>
                    <button className="chip" type="button" aria-pressed={view === "timeline"} onClick={() => setView("timeline")}
                      title="Timeline: your notes grouped by day, Today and Yesterday first, then older dates">Timeline</button>
                  </div>
                </div>
              )}
              {user && (view === "grid" || !visibleNotes || visibleNotes.length === 0) && <NoteList notes={visibleNotes} {...listProps} emptyText={emptyText} />}
              {user && view === "table" && visibleNotes && visibleNotes.length > 0 && (
                <>
                  {msg && <p className="error" role="alert">{msg}</p>}
                  {list_msg && <p className="error" role="alert">{list_msg}</p>}
                  <NoteTable notes={visibleNotes} deleting={deleting} flagging={flagging} onOpen={open} onEdit={edit} onDelete={remove} onFlag={flag} onExport={export_note} />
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
      {exporting && <ExportDialog {...exporting} onClose={() => setExporting(null)} />}
      <ConfirmDialog open={!!confirming} title="Remove this note?"
        message={`"${confirming?.title || "Untitled"}" will be removed. This cannot be undone.`}
        confirmLabel="Remove" onCancel={() => setConfirming(null)} onConfirm={() => { if (confirming) void remove_now(confirming); }} />
    </div>
  );
}
export default Dashboard;
