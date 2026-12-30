import {useEffect, type RefObject} from "react";

// while a popup is open, a click outside its box closes it, and so does Escape (which returns focus to its button)
export function use_dismiss(open: boolean, box: RefObject<HTMLElement | null>, button: RefObject<HTMLElement | null>, close: () => void) {
    useEffect(() => {
        if (!open) return;
        const outside = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) close(); };
        const escape = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            close();
            button.current?.focus();
        };
        document.addEventListener("mousedown", outside);
        document.addEventListener("keydown", escape);
        return () => {
            document.removeEventListener("mousedown", outside);
            document.removeEventListener("keydown", escape);
        };
    });
}
