import {sort_options, type TimeSort} from "../note_time.ts";

export type SidebarItem = "all" | "important" | "timeline" | "archive" | "labels";

type Props = {
    active: SidebarItem;
    onSelect: (item: SidebarItem) => void;
    sort: TimeSort;
    onSort: (sort: TimeSort) => void;
    collapsed?: boolean;
    onToggle?: () => void;
    userName?: string;
    onLogout?: () => void;
    onProfile?: () => void;
};

// first letter of the name, any language; "?" while the name is not loaded
export const initial = (name: string) => [...name.trim()][0]?.toUpperCase() ?? "?";

const icon_paths: Record<SidebarItem | "archive" | "sort" | "collapse" | "expand" | "logout", string> = {
    all: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    important: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z",
    timeline: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
    archive: "M3 5h18v4H3zM5 9v10h14V9M10 13h4",
    labels: "M3 12V4h8l10 10-8 8zM7.5 7.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6",
    sort: "M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3",
    collapse: "M4 4h16v16H4zM9 4v16M15 9l-3 3 3 3",
    expand: "M4 4h16v16H4zM9 4v16M13 9l3 3-3 3",
    logout: "M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10",
};

export const SidebarIcon = ({name}: {name: keyof typeof icon_paths}) => (
    <svg className="side-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icon_paths[name]} /></svg>
);

const items: {id: SidebarItem; label: string}[] = [
    {id: "all", label: "All notes"},
    {id: "important", label: "Important"},
    {id: "timeline", label: "Timeline"},
    {id: "archive", label: "Archive"},
    {id: "labels", label: "Edit labels"},
];

// shown when the pointer rests on an item (and read out by screen readers)
const hints: Partial<Record<SidebarItem, string>> = {
    timeline: "Timeline: your notes grouped by day, Today and Yesterday first, then older dates",
    labels: "Create, rename and delete labels",
};

// left navigation: which notes to show, and the shared sort list; minimizes to icons
function Sidebar({active, onSelect, sort, onSort, collapsed = false, onToggle, userName = "", onLogout, onProfile}: Props) {
    return (
        <aside className={collapsed ? "sidebar collapsed" : "sidebar"} aria-label="Notes sidebar">
            {onToggle && <button className="side-item side-toggle" type="button" aria-expanded={!collapsed}
                aria-label={collapsed ? "Expand sidebar" : "Minimize sidebar"} title={collapsed ? "Expand sidebar" : "Minimize sidebar"} onClick={onToggle}>
                <SidebarIcon name={collapsed ? "expand" : "collapse"} />
            </button>}
            <nav className="side-group" aria-label="Show">
                {items.map((it) => (
                    <button key={it.id} className="side-item" type="button" aria-current={active === it.id ? "page" : undefined}
                        title={hints[it.id] ?? it.label} aria-label={it.label} aria-description={hints[it.id]} onClick={() => onSelect(it.id)}>
                        <SidebarIcon name={it.id} /><span className="side-label">{it.label}</span>
                    </button>
                ))}
            </nav>
            {!collapsed && <div className="side-group side-sort" role="group" aria-label="Sort">
                <p className="side-heading"><SidebarIcon name="sort" /><span className="side-label">Sort</span></p>
                {sort_options.map((o) => (
                    <button key={o.value} className="side-item side-option" type="button" aria-pressed={sort === o.value}
                        onClick={() => onSort(o.value)}><span className="side-label">{o.label}</span></button>
                ))}
            </div>}
            {onLogout && <div className="side-profile">
                {onProfile
                    ? <button className="side-me" type="button" aria-label={`Profile: ${userName}`} onClick={onProfile}>
                        <span className="avatar" aria-hidden="true">{initial(userName)}</span>
                        <span className="who side-label" title={userName}>{userName}</span>
                    </button>
                    : <>
                        <span className="avatar" aria-hidden="true">{initial(userName)}</span>
                        <span className="who side-label" title={userName}>{userName}</span>
                    </>}
                <button className="side-item side-logout" type="button" aria-label="Log out" title="Log out" onClick={onLogout}>
                    <SidebarIcon name="logout" /><span className="side-label">Log out</span>
                </button>
            </div>}
        </aside>
    );
}
export default Sidebar;
