import {useEffect, useRef} from "react";

type Props = {
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
    id?: string; // prefix for its element ids, when more than one dialog is on the page
};

// the app's own confirm box instead of the browser's window.confirm. Uses <dialog>, so the browser
// keeps focus inside it, Escape cancels, and the page behind cannot be clicked. Cancel gets focus first.
function ConfirmDialog({open, title, message, confirmLabel, onConfirm, onCancel, id = "confirm"}: Props) {
    const box = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const d = box.current;
        if (!d) return;
        if (open && !d.open) d.showModal();
        if (!open && d.open) d.close();
    }, [open]);

    return (
        <dialog ref={box} className="confirm-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-message`}
            onCancel={(e) => { e.preventDefault(); onCancel(); }}>
            <h2 id={`${id}-title`} className="confirm-title">{title}</h2>
            <p id={`${id}-message`} className="confirm-message">{message}</p>
            <div className="confirm-actions">
                <button className="btn" type="button" autoFocus onClick={onCancel}>Cancel</button>
                <button className="btn danger" type="button" onClick={onConfirm}>{confirmLabel}</button>
            </div>
        </dialog>
    );
}
export default ConfirmDialog;
