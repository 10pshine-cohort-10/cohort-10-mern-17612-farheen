import type {Note} from "../api";
import {initials, note_stats} from "../note_stats.ts";
import {time_label} from "../note_time.ts";

type Props = {
    user: {name: string; email: string};
    notes: Note[];
    onBack: () => void;
    onLogout: () => void;
};

// account details and note numbers; read only, the backend has no profile edit route
function Profile({user, notes, onBack, onLogout}: Props) {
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
            <div className="actions">
                <button className="btn" type="button" onClick={onLogout}>Log out</button>
            </div>
        </section>
    );
}
export default Profile;
