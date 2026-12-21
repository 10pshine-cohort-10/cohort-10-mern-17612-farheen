import type {Note} from "../api";
import {initials, note_stats} from "../note_stats.ts";
import {time_label} from "../note_time.ts";

type Props = {
    user: {name: string; email: string};
    notes: Note[];
    onBack: () => void;
    onLogout: () => void;
    onExport?: () => void;
};

// account details, note numbers, and a backup file of all notes; the backend has no profile edit route
function Profile({user, notes, onBack, onLogout, onExport}: Props) {
    const stats = note_stats(notes);
    return (
        <section className="profile" aria-labelledby="profile-title">
            <button className="link small" type="button" onClick={onBack}>Back to notes</button>
            <div className="profile-head">
                <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
                <div>
                    <h1 className="display" id="profile-title">{user.name}</h1>
                    <p className="lead">{user.email}</p>
                </div>
            </div>
            <dl className="stats">
                <div className="stat"><dt>Notes</dt><dd>{stats.total}</dd></div>
                <div className="stat"><dt>Starred</dt><dd>{stats.starred}</dd></div>
                <div className="stat"><dt>Formatted</dt><dd>{stats.formatted}</dd></div>
                <div className="stat">
                    <dt>Last updated</dt>
                    <dd>{stats.lastUpdated ? <time dateTime={stats.lastUpdated}>{time_label(stats.lastUpdated)}</time> : "No notes yet"}</dd>
                </div>
            </dl>
            {onExport && <section className="backup" aria-labelledby="backup-title">
                <h2 id="backup-title">Export all notes</h2>
                <p className="lead">Saves all your notes in one Word, text or JSON file. JSON keeps everything, also labels and dates. To add a file back, use Import notes, beside Add Note.</p>
                <div className="actions">
                    <button className="btn" type="button" disabled={!notes.length} onClick={onExport}>Export notes</button>
                </div>
            </section>}
            <div className="actions">
                <button className="btn" type="button" onClick={onLogout}>Log out</button>
            </div>
        </section>
    );
}
export default Profile;
