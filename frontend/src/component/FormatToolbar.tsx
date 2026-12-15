import {action_labels, highlight_colors, type FormatAction, type HighlightColor} from "../rich_text.ts";

type Props = {
    active: Set<FormatAction>;
    color: HighlightColor;
    disabled?: boolean;
    onAction: (action: FormatAction) => void;
    onColor: (color: HighlightColor) => void;
};

const marks: Record<FormatAction, string> = {
    bold: "B", italic: "I", underline: "U", strike: "S", bullet: "•", numbered: "1.", heading: "H", highlight: "", clear: "Tx",
};
const order: FormatAction[] = ["bold", "italic", "underline", "strike", "heading", "bullet", "numbered", "highlight", "clear"];

// mouse down is cancelled so clicking a button keeps the text selection in the editor
function FormatToolbar({active, color, disabled = false, onAction, onColor}: Props) {
    return (
        <div className="format-bar" role="toolbar" aria-label="Text formatting">
            {order.map((action) => (
                <button key={action} type="button" className={`fmt fmt-${action}`} disabled={disabled}
                    aria-label={action_labels[action]} title={action_labels[action]}
                    aria-pressed={action === "clear" ? undefined : active.has(action)}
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
        </div>
    );
}
export default FormatToolbar;
