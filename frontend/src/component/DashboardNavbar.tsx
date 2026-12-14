import {useEffect, useState, type FocusEvent} from "react";
import Logo from "./Logo.tsx";

type Props = {
    userName: string;
    onNavigate: (destination: "notes" | "new-note") => void;
    onLogout: () => void;
};

export function note_count_label(count: number) {
    return `${count} ${count === 1 ? "note" : "notes"}`;
}

export function navbar_is_compact(scrollY: number, hovered: boolean, focused: boolean) {
    return scrollY > 80 && !hovered && !focused;
}

function DashboardNavbar({userName, onNavigate, onLogout}: Props) {
    const [scrollY, setScrollY] = useState(0);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const compact = navbar_is_compact(scrollY, hovered, focused);

    useEffect(() => {
        const updateScroll = () => setScrollY(window.scrollY);
        updateScroll();
        window.addEventListener("scroll", updateScroll, {passive: true});
        return () => window.removeEventListener("scroll", updateScroll);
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
            </nav>
            <div className="topbar-user">
                <span className="who" title={userName}>{userName}</span>
                <button className="btn" type="button" onClick={onLogout}>Log out</button>
            </div>
        </header>
    );
}
export default DashboardNavbar;
