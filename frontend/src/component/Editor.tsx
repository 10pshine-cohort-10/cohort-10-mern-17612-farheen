import {useEffect, useRef, useState, type FormEvent, type KeyboardEvent} from "react";
import {api, error_message, error_status, type Note} from "../api";
import {check_body, check_note, clip_title, title_count} from "../validate.ts";
import {title_class, type TitleStyleView} from "../note_title_style.ts";
import {submit_note} from "../note_submit.ts";
import EditorActions, {EditorNotice} from "./EditorActions.tsx";
import FormatToolbar from "./FormatToolbar.tsx";
import LabelField from "./LabelField.tsx";
import type {LabelsView} from "../note_labels.ts";
import {set_style, style_value, styled_by, type StylePrefix} from "../text_style.ts";
import {active_formats, drop_spare_line, note_body, run_action, sanitize, to_html, to_plain,
    type FormatAction, type FormatContext, type HighlightColor, type FontSize, type TextColor, type TextFont} from "../rich_text.ts";

type Props = {
    note?: Note;
  onSave: (note: Note, problem?: string) => void; // problem: saved, but not completely
    allLabels?: string[];
    onCancel: () => void;
  onExpired: (old: string | null) => void;
};

const empty_line = () => {
    const line = document.createElement("div");
    line.appendChild(document.createElement("br"));
    return line;
};

// a code block at the very end leaves nowhere to click for normal text, so keep a line under it
const keep_line_after_code = (box: HTMLElement | null) => {
    if (box?.lastElementChild?.tagName === "PRE" && box.lastElementChild === box.lastChild) box.append(empty_line());
};

function Editor({note, allLabels = [], onSave, onCancel, onExpired}: Props) {
    const [title, setTitle] = useState(note?.title ?? "");
  // title style: italic (the default) or normal, and underline on or off
  const [title_italic, setTitleItalic] = useState(note?.title_italic ?? true);
  const [title_underline, setTitleUnderline] = useState(note?.title_underline ?? false);
  const [labels, setLabels] = useState(note?.labels ?? []);
  const [body, setBody] = useState(() => to_html(note?.content));
    const [tried, setTried] = useState(false);
  const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);
  const [active, setActive] = useState<Set<FormatAction>>(new Set());
  const [color, setColor] = useState<HighlightColor>("yellow");
  const [size, setSize] = useState<FontSize>("");
  const [font, setFont] = useState<TextFont>("");
  const [text_color, setTextColor] = useState<TextColor | "">("");
  const box = useRef<HTMLDivElement>(null);

  // the editable box is filled once; after that the browser owns its content and onInput copies it out
  useEffect(() => {
      box.current?.replaceChildren(...note_body(note?.content).childNodes); // cleaned nodes, never raw HTML
      keep_line_after_code(box.current);
  }, [note]);

  // tags from the selection up to the editable box, innermost first
  const tags_around = () => {
      const tags: string[] = [];
      let n: Node | null = window.getSelection()?.anchorNode ?? null;
      while (n && n !== box.current) {
          if (n instanceof HTMLElement) tags.push(n.tagName);
          n = n.parentNode;
      }
      return n ? tags : [];
  };

  const refresh = () => {
      setActive(active_formats(tags_around(), (c) => document.queryCommandState(c)));
      const at = window.getSelection()?.anchorNode ?? null;
      setSize(style_value(styled_by(box.current, at, "fs-"), "fs-") as FontSize);
      setFont(style_value(styled_by(box.current, at, "ff-"), "ff-") as TextFont);
      setTextColor(style_value(styled_by(box.current, at, "tc-"), "tc-") as TextColor | "");
  };

  useEffect(() => {
      document.addEventListener("selectionchange", refresh);
      return () => document.removeEventListener("selectionchange", refresh);
  });

  const read_box = () => {
      setMsg("");
      keep_line_after_code(box.current);
      setBody(drop_spare_line(sanitize(box.current?.innerHTML ?? "")));
      refresh();
  };

  const closest = (tag: string) => {
      let n: Node | null = window.getSelection()?.anchorNode ?? null;
      while (n && n !== box.current) {
          if (n instanceof HTMLElement && n.tagName === tag.toUpperCase()) return n;
          n = n.parentNode;
      }
      return null;
  };

  const ctx: FormatContext = {
      exec: (command, value) => { document.execCommand(command, false, value); },
      in_tag: (tag) => !!closest(tag),
      wrap_mark: (c) => set_style(box.current, "hl-", c),
      unwrap_mark: () => {
          const mark = closest("mark");
          const sel = window.getSelection();
          if (mark && sel?.isCollapsed) {
              // cursor in a highlight: keep it, and type on after it without highlight
              const holder = document.createTextNode("​");
              mark.after(holder);
              sel.collapse(holder, 1);
              return;
          }
          set_style(box.current, "hl-", "");
      },
      clear: () => {
          const sel = window.getSelection();
          if (!box.current || !sel || !box.current.contains(sel.anchorNode)) return;
          // nothing selected: clear only the line the cursor is on, not the whole note
          if (sel.isCollapsed) {
              sel.modify("move", "backward", "lineboundary");
              sel.modify("extend", "forward", "lineboundary");
          }
          // drop bold/italic/underline/strike, then highlights, heading, quote, code and lists around it
          document.execCommand("removeFormat");
          if (!sel.rangeCount) return;
          const range = sel.getRangeAt(0); // read after removeFormat, it rebuilds the nodes
          const around = closest("mark");
          if (around) around.replaceWith(...around.childNodes);
          box.current.querySelectorAll("mark, span").forEach((m) => { if (range.intersectsNode(m)) m.replaceWith(...m.childNodes); });
          if (closest("h3") || closest("blockquote") || closest("pre")) document.execCommand("formatBlock", false, "div");
          if (closest("ol")) document.execCommand("insertOrderedList");
          if (closest("ul")) document.execCommand("insertUnorderedList");
      },
  };

  // Enter at the end of a quote, or on an empty last line of a code block, goes back to a normal line
  const leave_block = (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key !== "Enter" || e.shiftKey) return;
      const sel = window.getSelection();
      const block = closest("blockquote") ?? closest("pre");
      if (!block || !sel?.isCollapsed) return;
      const rest = document.createRange();
      rest.setStart(sel.anchorNode ?? block, sel.anchorOffset);
      rest.setEnd(block, block.childNodes.length);
      if (rest.toString().replace(/​/g, "") !== "") return; // cursor is not at the end
      if (block.tagName === "PRE") {
          const text = block.innerText;
          if (!text.endsWith("\n") && text !== "") return; // a code block takes new lines until one is left empty
          if (block.lastChild?.nodeName === "BR") block.lastChild.remove();
          else if (block.lastChild?.nodeType === Node.TEXT_NODE) block.lastChild.textContent = (block.lastChild.textContent ?? "").replace(/\n$/, "");
      }
      e.preventDefault();
      // use the empty line already under the block, if there is one
      const next = block.nextElementSibling;
      const line = next?.tagName === "DIV" && !next.textContent ? next : empty_line();
      if (line !== next) block.after(line);
      sel.collapse(line, 0);
      read_box();
  };

  // "" (Normal, Default, No highlight) takes the style off
  const apply_style = (prefix: StylePrefix, value: string) => {
      box.current?.focus();
      set_style(box.current, prefix, value);
      read_box();
  };

  const act = (action: FormatAction) => {
      box.current?.focus();
      run_action(action, ctx, color);
      read_box();
  };

  // the highlight button then repeats the picked color
  const pick_color = (c: HighlightColor | "") => {
      if (c) setColor(c);
      apply_style("hl-", c);
  };

  const error = check_note(title, to_plain(body)) || ([...body].length > 20000 ? "Note is too long (20000 characters max)" : "")
      || check_body(to_plain(body));
    const shown = tried ? error : "";

  async function save(e: FormEvent) {
      e.preventDefault();
    setTried(true);
      if (error || busy) return;
      setBusy(true);
    const mine = localStorage.getItem("token");
    let labels_error = "";
    let style_error = "";
      try {
        const result = await submit_note({
            note,
            title,
            content: to_plain(body) ? body : "",
            token: mine,
            request: async (target, title, content) => {
                const data = {title, content};
                const res = target
                    ? await api.put<Note>(`/api/notes/${target.id}`, data)
                    : await api.post<Note>("/api/notes", data);
                let saved: Note = {...res.data, title_italic: note?.title_italic ?? true, title_underline: note?.title_underline ?? false};
                if (saved.title_italic !== title_italic || saved.title_underline !== title_underline) {
                    try {
                        const style = (await api.patch<TitleStyleView>(`/api/notes/${saved.id}/title-style`,
                            {italic: title_italic, underline: title_underline})).data;
                        saved = {...saved, title_italic: style.italic, title_underline: style.underline};
                    }
                    catch (err) {
                        style_error = `The note is saved, but its title style is not: ${error_message(err)}`;
                    }
                }
                if (labels.join("\n") !== (note?.labels ?? []).join("\n")) {
                    try {
                        saved = {...saved, labels: (await api.patch<LabelsView>(`/api/notes/${saved.id}/labels`, {labels})).data.labels};
                    }
                    catch (err) {
                        labels_error = `The note is saved, but its labels are not: ${error_message(err)}`;
                    }
                }
                return saved;
            },
            onSave: (saved) => onSave(saved, [style_error, labels_error].filter(Boolean).join(" ")),
            onExpired,
            status: error_status,
            message: error_message,
        });
        if (result.kind === "error") setMsg(result.message);
    }
      finally {
        setBusy(false);
    }
  }

  return (
    <form className="editor" aria-label={note ? "edit note" : "new note"} noValidate onSubmit={save}>
        <EditorActions busy={busy} isEditing={!!note} onCancel={onCancel} />

      <div className="title-style" role="group" aria-label="Title style">
        <button type="button" className="fmt" aria-pressed={!title_italic} onClick={() => setTitleItalic(false)} disabled={busy}>Normal</button>
        <button type="button" className="fmt" aria-pressed={title_italic} onClick={() => setTitleItalic(true)} disabled={busy}><i>Italic</i></button>
        <button type="button" className="fmt" aria-pressed={title_underline} onClick={() => setTitleUnderline(!title_underline)} disabled={busy}><u>Underline</u></button>
      </div>
      <input className={`title-input ${title_class({title_italic, title_underline})}`} aria-label="Note title" placeholder="Untitled"
        value={title} onChange={(e) => { setMsg(""); setTitle(clip_title(e.target.value)); }} readOnly={busy}
        aria-invalid={shown ? true : undefined} aria-describedby={shown ? "note-error title-count" : "title-count"} />
      <span id="title-count" className={title_count(title).full ? "title-count full" : "title-count"}>{title_count(title).text}</span>
      <LabelField labels={labels} allLabels={allLabels} busy={busy} onChange={setLabels} />
      <FormatToolbar active={active} color={color} disabled={busy} onAction={act} onColor={pick_color}
        size={size} onSize={(s) => apply_style("fs-", s)} font={font} onFont={(f) => apply_style("ff-", f)} textColor={text_color} onTextColor={(c) => apply_style("tc-", c)} />
      <div ref={box} className="body-input rich" role="textbox" tabIndex={0} aria-multiline="true" aria-label="Note text"
        contentEditable={!busy} suppressContentEditableWarning data-placeholder="Start writing..."
        onInput={read_box} onKeyDown={leave_block} onKeyUp={refresh} onMouseUp={refresh}
        aria-invalid={shown ? true : undefined} aria-describedby={shown ? "note-error" : undefined} />
        <p className="field-error" id="note-error" role="alert">{shown}</p>

        <EditorNotice message={msg} />
    </form>
  );
}
export default Editor;
