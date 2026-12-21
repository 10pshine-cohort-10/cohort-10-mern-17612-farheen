import {useEffect, useRef, useState, type ReactNode} from "react";
import {color_hex, type AnyColor} from "../rich_text.ts";
import {use_dismiss} from "../use_dismiss.ts";

type Props<C extends string> = {
    name: string;
    options: {value: C; label: string; className: string}[];
    current: string;
    disabled: boolean;
    onPick: (value: C | AnyColor) => void;
    children: ReactNode;
};

// a toolbar button (children) with a small arrow beside it that opens its colors, as in Word
function ColorMenu<C extends string>({name, options, current, disabled, onPick, children}: Props<C>) {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLSpanElement>(null);
    const arrow = useRef<HTMLButtonElement>(null);
    const picker = useRef<HTMLInputElement>(null);
    const [hex, setHex] = useState("#7a4e2d");

    // React's onChange runs on every move inside the color picker; the browser's own change event runs once, when it closes
    useEffect(() => {
        const input = picker.current;
        const done = () => {
            if (!input) return;
            setHex(input.value);
            setOpen(false);
            onPick(`x${input.value.slice(1)}`);
        };
        input?.addEventListener("change", done);
        return () => input?.removeEventListener("change", done);
    });

    use_dismiss(open, box, arrow, () => setOpen(false));

    return (
        <span className="fmt-split" ref={box}>
            {children}
            <button ref={arrow} type="button" className="fmt fmt-arrow" disabled={disabled} aria-label={`${name} colors`} aria-expanded={open}
                onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(!open)}><span aria-hidden="true">▾</span></button>
            <span className="fmt-colors" role="group" aria-label={`${name} color choices`} hidden={!open}>
                {options.map((o) => (
                    <button key={o.value} type="button" className={`fmt-color ${o.className}`} disabled={disabled}
                        aria-label={o.label} aria-pressed={o.value === current}
                        onMouseDown={(e) => e.preventDefault()} onClick={() => { setOpen(false); onPick(o.value); }} />
                ))}
                <label className="fmt-more" onMouseDown={(e) => e.preventDefault()}>
                    <input ref={picker} type="color" defaultValue={color_hex(current) || hex} disabled={disabled} />More colors
                </label>
            </span>
        </span>
    );
}
export default ColorMenu;
