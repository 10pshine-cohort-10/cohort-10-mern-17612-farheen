import {action_labels, font_sizes, highlight_colors, one_shot, text_colors,
    type FontSize, type FormatAction, type HighlightColor, type TextColor} from "../rich_text.ts";

type Props = {
    active: Set<FormatAction>;
    color: HighlightColor;
    disabled?: boolean;
    onAction: (action: FormatAction) => void;
    onColor: (color: HighlightColor) => void;
    size?: FontSize;
    onSize?: (size: FontSize) => void;
    textColor?: TextColor | "";
    onTextColor?: (color: TextColor | "") => void;
};

const size_marks: Record<FontSize, string> = {small: "S", "": "A", large: "L", huge: "XL"};
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

const marks: Record<FormatAction, string> = {
    bold: "B", italic: "I", underline: "U", strike: "S", bullet: "•", numbered: "1.", heading: "H", highlight: "", clear: "Tx",
    quote: "❝", code: "</>", divider: "—", undo: "↶", redo: "↷",
};
const order: FormatAction[] = ["bold", "italic", "underline", "strike", "heading", "quote", "code", "bullet", "numbered", "divider",
    "highlight", "clear", "undo", "redo"];

// mouse down is cancelled so clicking a button keeps the text selection in the editor
function FormatToolbar({active, color, disabled = false, onAction, onColor, size = "", onSize, textColor = "", onTextColor}: Props) {
    return (
        <div className="format-bar" role="toolbar" aria-label="Text formatting">
            {order.map((action) => (
                <button key={action} type="button" className={`fmt fmt-${action}`} disabled={disabled}
                    aria-label={action_labels[action]} title={action_labels[action]}
                    aria-pressed={one_shot.includes(action) ? undefined : active.has(action)}
                    onMouseDown={(e) => e.preventDefault()} onClick={() => onAction(action)}>
                    {action === "highlight" ? <span className={`swatch hl-${color}`} aria-hidden="true" /> : <span aria-hidden="true">{marks[action]}</span>}
                </button>
            ))}
            <span className="fmt-colors" role="group" aria-label="Highlight color">
                {highlight_colors.map((c) => (
                    <button key={c} type="button" className={`fmt-color hl-${c}`} disabled={disabled}
                        aria-label={`${c[0].toUpperCase()}${c.slice(1)} highlight`} aria-pressed={c === color}
                        onMouseDown={(e) => e.preventDefault()} onClick={() => onColor(c)} />
                ))}
            </span>
            {onSize && <span className="fmt-group" role="group" aria-label="Text size">
                {font_sizes.map((s) => (
                    <button key={s.label} type="button" className={`fmt fmt-size-${s.value || "normal"}`} disabled={disabled}
                        aria-label={`${s.label} text`} title={`${s.label} text`} aria-pressed={size === s.value}
                        onMouseDown={(e) => e.preventDefault()} onClick={() => onSize(s.value)}>
                        <span aria-hidden="true">{size_marks[s.value]}</span>
                    </button>
                ))}
            </span>}
            {onTextColor && <span className="fmt-group" role="group" aria-label="Text color">
                <button type="button" className="fmt fmt-text-default" disabled={disabled} aria-label="Default text color"
                    title="Default text color" aria-pressed={textColor === ""}
                    onMouseDown={(e) => e.preventDefault()} onClick={() => onTextColor("")}><span aria-hidden="true">A</span></button>
                {text_colors.map((c) => (
                    <button key={c} type="button" className={`fmt tc-${c}`} disabled={disabled}
                        aria-label={`${cap(c)} text`} title={`${cap(c)} text`} aria-pressed={textColor === c}
                        onMouseDown={(e) => e.preventDefault()} onClick={() => onTextColor(c)}><span aria-hidden="true">A</span></button>
                ))}
            </span>}
        </div>
    );
}
export default FormatToolbar;
