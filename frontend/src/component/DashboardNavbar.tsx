import {useEffect, useRef, useState, type FocusEvent} from "react";
import Logo from "./Logo.tsx";

export type Destination = "notes" | "new-note" | "profile";

type Props = {
    userName: string;
    searchQuery: string;
    onSearchChange: (query: string) => void;
    onNavigate: (destination: Destination) => void;
    onLogout: () => void;
};

export function note_count_label(count: number) {
    return `${count} ${count === 1 ? "note" : "notes"}`;
}

export function navbar_is_compact(scrollY: number, hovered: boolean, focused: boolean, scrollingUp = false) {
    return scrollY > 80 && !hovered && !focused && !scrollingUp;
}

function DashboardNavbar({userName, searchQuery, onSearchChange, onNavigate, onLogout}: Props) {
    const [scrollY, setScrollY] = useState(0);
    const [scrollingUp, setScrollingUp] = useState(false);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const lastScrollY = useRef(0);
    const compact = navbar_is_compact(scrollY, hovered, focused, scrollingUp);

    useEffect(() => {
        const updateScroll = () => {
            const currentScrollY = window.scrollY;
            setScrollY(currentScrollY);
            setScrollingUp(currentScrollY < lastScrollY.current);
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
            onFocusCapture={() => setFocused(true)}
            onBlurCapture={handleBlur}
        >
            <a className="topbar-brand" href="#notes" onClick={() => onNavigate("notes")} aria-label="Quick Notes home">
                <Logo height={32} iconOnly={compact} />
            </a>
            <nav className="topbar-nav" aria-label="Dashboard navigation">
                <a className="nav-link" href="#notes" onClick={() => onNavigate("notes")}>Notes</a>
                <a className="nav-link" href="#new-note" onClick={() => onNavigate("new-note")}>New note</a>
                <a className="nav-link" href="#profile" onClick={() => onNavigate("profile")}>Profile</a>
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
            <div className="topbar-user">
                <span className="who" title={userName}>{userName}</span>
                <button className="btn" type="button" onClick={onLogout}>Log out</button>
            </div>
        </header>
    );
}
export default DashboardNavbar;
