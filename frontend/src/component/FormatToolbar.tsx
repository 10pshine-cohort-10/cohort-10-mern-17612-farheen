import {useState, type CSSProperties} from "react";
import ColorMenu from "./ColorMenu.tsx";
import {action_labels, color_hex, font_sizes, highlight_colors, one_shot, text_colors, text_fonts,
    type FontSize, type FormatAction, type HighlightColor, type TextColor, type TextFont} from "../rich_text.ts";

type Props = {
    active: Set<FormatAction>;
    color: HighlightColor;
    disabled?: boolean;
    onAction: (action: FormatAction) => void;
    onColor: (color: HighlightColor | "") => void;
    size?: FontSize;
    onSize?: (size: FontSize) => void;
    font?: TextFont;
    onFont?: (font: TextFont) => void;
    textColor?: TextColor | "";
    onTextColor?: (color: TextColor | "") => void;
};

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
// a color from the picker has no class in index.css, so it is passed on as a variable
const picked_style = (name: "--hl" | "--tc", value: string) => (color_hex(value) ? {[name]: color_hex(value)} as CSSProperties : undefined);
const highlight_options = [...highlight_colors.map((c) => ({value: c, label: `${cap(c)} highlight`, className: `hl-${c}`})),
    {value: "" as const, label: "No highlight", className: "fmt-none"}];
const text_options = [{value: "" as const, label: "Default text color", className: ""},
    ...text_colors.map((c) => ({value: c, label: `${cap(c)} text`, className: `tc-${c}`}))];

const marks: Record<FormatAction, string> = {
    bold: "B", italic: "I", underline: "U", strike: "S", bullet: "•", numbered: "1.", heading: "H", highlight: "", clear: "Tx",
    quote: "❝", code: "</>", divider: "—", undo: "↶", redo: "↷",
};
const order: FormatAction[] = ["bold", "italic", "underline", "strike", "heading", "quote", "code", "bullet", "numbered", "divider",
    "highlight", "clear", "undo", "redo"];

// index.css shows each button's aria-label as a small tip on hover; mouse down is cancelled so clicking a button keeps the text selection in the editor
function FormatToolbar({active, color, disabled = false, onAction, onColor, size = "", onSize, font = "", onFont, textColor = "", onTextColor}: Props) {
    // the text color button repeats the last color picked, like the highlight button
    const [last, setLast] = useState<TextColor>("red");
    const pick_text = (c: TextColor | "") => {
        if (c) setLast(c);
        onTextColor?.(c);
    };

    const button = (action: FormatAction) => (
        <button key={action} type="button" className={`fmt fmt-${action}`} disabled={disabled} aria-label={action_labels[action]}
            aria-pressed={one_shot.includes(action) ? undefined : active.has(action)}
            onMouseDown={(e) => e.preventDefault()} onClick={() => onAction(action)}>
            {action === "highlight" ? <span className={`swatch hl-${color}`} style={picked_style("--hl", color)} aria-hidden="true" /> : <span aria-hidden="true">{marks[action]}</span>}
        </button>
    );

    return (
        <div className="format-bar" role="toolbar" aria-label="Text formatting">
            {onFont && <span className="fmt-pick" data-tip="Font">
                <select className="fmt fmt-font" aria-label="Font" value={font} disabled={disabled} onChange={(e) => onFont(e.target.value as TextFont)}>
                    {text_fonts.map((f) => <option key={f.value} value={f.value} className={f.value && `ff-${f.value}`}>{f.label}</option>)}
                </select>
            </span>}
            {onSize && <span className="fmt-pick" data-tip="Font size">
                <select className="fmt" aria-label="Font size" value={size} disabled={disabled} onChange={(e) => onSize(e.target.value as FontSize)}>
                    {font_sizes.map((s) => <option key={s.px} value={s.value}>{s.px}</option>)}
                </select>
            </span>}
            {order.map((action) => (action === "highlight"
                ? <ColorMenu key={action} name="Highlight" options={highlight_options} current={color} disabled={disabled} onPick={onColor}>{button(action)}</ColorMenu>
                : button(action)))}
            {onTextColor && <ColorMenu name="Text" options={text_options} current={textColor} disabled={disabled} onPick={pick_text}>
                <button type="button" className="fmt" disabled={disabled} aria-label="Text color" aria-pressed={textColor !== ""}
                    onMouseDown={(e) => e.preventDefault()} onClick={() => pick_text(last)}>
                    <span className="text-mark" aria-hidden="true">A<span className={`text-bar tc-${last}`} style={picked_style("--tc", last)} /></span>
                </button>
            </ColorMenu>}
        </div>
    );
}
export default FormatToolbar;
