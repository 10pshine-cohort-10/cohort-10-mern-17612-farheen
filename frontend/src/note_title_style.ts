import type {Note} from "./api";

export type TitleStyleView = {id: string; italic: boolean; underline: boolean};

// GET /api/notes has no title style, it comes from GET /api/notes/title-styles
export const with_title_styles = (notes: Note[], list: TitleStyleView[]) => {
    const by_id = new Map(list.map((s) => [s.id, s]));
    return notes.map((n) => {
        const s = by_id.get(n.id);
        return s ? {...n, title_italic: s.italic, title_underline: s.underline} : n;
    });
};

// classes for a title: italic unless set to normal, underline only when turned on
export const title_class = (note: Pick<Note, "title_italic" | "title_underline">) =>
    `${note.title_italic === false ? "title-normal" : "title-italic"}${note.title_underline ? " title-underline" : ""}`;
