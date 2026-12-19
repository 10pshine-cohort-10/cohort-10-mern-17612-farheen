import {useEffect, useRef, useState, type FocusEvent} from "react";
import Logo from "./Logo.tsx";
import {sort_options, type TimeSort} from "../note_time.ts";

export type Destination = "notes" | "new-note" | "profile";

// links, the user block and the sort/filter tools only show when their handlers are given;
// the dashboard keeps links and the user in the sidebar and puts sort and filter up here
type Props = {
    userName?: string;
    searchQuery: string;
    onSearchChange: (query: string) => void;
    onNavigate?: (destination: Destination) => void;
    onLogout?: () => void;
    sort?: TimeSort;
    onSort?: (sort: TimeSort) => void;
    importantOnly?: boolean;
    onImportantOnly?: (on: boolean) => void;
    labels?: string[];
    label?: string;
    onLabel?: (label: string) => void;
    onHome?: () => void;
};

export function note_count_label(count: number) {
    return `${count} ${count === 1 ? "note" : "notes"}`;
}

export function navbar_is_compact(scrollY: number, hovered: boolean, focused: boolean, scrollingUp = false) {
    return scrollY > 80 && !hovered && !focused && !scrollingUp;
}

function DashboardNavbar({userName = "", searchQuery, onSearchChange, onNavigate, onLogout, sort, onSort, importantOnly = false, onImportantOnly, labels = [], label = "", onLabel, onHome}: Props) {
    const [scrollY, setScrollY] = useState(0);
    const [scrollingUp, setScrollingUp] = useState(false);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const [phone, setPhone] = useState(false);
    const lastScrollY = useRef(0);
    // on phones the bar is two rows; collapsing would change its height, so it stays open there
    const compact = !phone && navbar_is_compact(scrollY, hovered, focused, scrollingUp);

    useEffect(() => {
        const updateScroll = () => {
            const currentScrollY = window.scrollY;
            setScrollY(currentScrollY);
            setPhone(window.matchMedia("(max-width: 860px)").matches);
            // trackpads wobble by a pixel or two; only a real move of 6px or more changes the direction
            const moved = currentScrollY - lastScrollY.current;
            if (Math.abs(moved) < 6) return;
            setScrollingUp(moved < 0);
            lastScrollY.current = currentScrollY;
        };
        // one listener, at most one state update per animation frame
        let frame = 0;
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(() => { frame = 0; updateScroll(); });
        };
        updateScroll();
        window.addEventListener("scroll", onScroll, {passive: true});
        return () => {
            window.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
    }, []);

    const handleBlur = (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
    };

    return (
        <header
            className={compact ? "topbar compact" : "topbar"}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
            // a clicked button or list keeps focus; only keyboard focus or the search box may hold the bar open
            onFocusCapture={(event) => setFocused(event.target.matches(":focus-visible"))}
            onBlurCapture={handleBlur}
        >
            <a className="topbar-brand" href="#notes" onClick={() => (onHome ? onHome() : onNavigate?.("notes"))} aria-label="Quick Notes, go to all notes">
                <Logo height={32} iconOnly={compact} />
            </a>
            <nav className="topbar-nav" aria-label="Dashboard navigation">
                {onNavigate && <>
                    <a className="nav-link" href="#notes" onClick={() => onNavigate("notes")}>Notes</a>
                    <a className="nav-link" href="#new-note" onClick={() => onNavigate("new-note")}>New note</a>
                    <a className="nav-link" href="#profile" onClick={() => onNavigate("profile")}>Profile</a>
                </>}
                <div className="topbar-search">
                    <input
                        type="search"
                        aria-label="Search notes"
                        placeholder="Search notes"
                        value={searchQuery}
                        onChange={(event) => onSearchChange(event.target.value)}
                    />
                    <button
                        className="search-clear"
                        type="button"
                        aria-label="Clear search"
                        onClick={() => onSearchChange("")}
                        disabled={!searchQuery}
                    >×</button>
                </div>
            </nav>
            {/* sort and filter sit on the right, the search stays in the middle */}
            {(onSort || onImportantOnly || onLabel) && <div className="topbar-tools">
                {onLabel && <span className="sort-select">
                    <select aria-label="Filter by label" value={label} onChange={(e) => onLabel(e.target.value)}>
                        <option value="">All labels</option>
                        {labels.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                </span>}
                {onSort && sort && <span className="sort-select">
                    <select aria-label="Sort notes" value={sort} onChange={(e) => onSort(e.target.value as TimeSort)}>
                        {sort_options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                </span>}
                {onImportantOnly && <button className="chip" type="button" aria-pressed={importantOnly}
                    onClick={() => onImportantOnly(!importantOnly)}>Important only</button>}
            </div>}
            {onLogout && <div className="topbar-user">
                <span className="who" title={userName}>{userName}</span>
                <button className="btn" type="button" onClick={onLogout}>Log out</button>
            </div>}
        </header>
    );
}
export default DashboardNavbar;
