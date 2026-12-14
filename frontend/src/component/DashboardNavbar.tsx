import Logo from "./Logo.tsx";

type Props = {
    userName: string;
    noteCount: number;
    onNavigate: (destination: "notes" | "new-note") => void;
    onLogout: () => void;
};

export function note_count_label(count: number) {
    return `${count} ${count === 1 ? "note" : "notes"}`;
}

function DashboardNavbar({userName, noteCount, onNavigate, onLogout}: Props) {
    return (
        <header className="topbar">
            <a className="topbar-brand" href="#notes" onClick={() => onNavigate("notes")} aria-label="Quick Notes home">
                <Logo height={32} />
            </a>
            <nav className="topbar-nav" aria-label="Dashboard navigation">
                <a className="nav-link" href="#notes" onClick={() => onNavigate("notes")}>Notes</a>
                <a className="nav-link" href="#new-note" onClick={() => onNavigate("new-note")}>New note</a>
                <span className="note-count" aria-live="polite">{note_count_label(noteCount)}</span>
            </nav>
            <div className="topbar-user">
                <span className="who" title={userName}>{userName}</span>
                <button className="btn" type="button" onClick={onLogout}>Log out</button>
            </div>
        </header>
    );
}
export default DashboardNavbar;
