import type {Note} from "./api";

// same names as note_colors in backend/models/note.ts; "default" is the normal card look
export const card_colors = [
    {name: "default", label: "Default"},
    {name: "coral", label: "Coral"},
    {name: "peach", label: "Peach"},
    {name: "sand", label: "Sand"},
    {name: "mint", label: "Mint"},
    {name: "sage", label: "Sage"},
    {name: "sky", label: "Sky"},
    {name: "lavender", label: "Lavender"},
] as const;

export type CardColor = typeof card_colors[number]["name"];
export type ColorView = {id: string; color: string};

// class for a colored card or note view; "" for the default look
export const color_class = (color?: string) => (color && color !== "default" ? `colored c-${color}` : "");

// GET /api/notes has no color, it comes from GET /api/notes/colors
export const with_colors = (notes: Note[], colors: ColorView[]) => {
    const by_id = new Map(colors.map((c) => [c.id, c.color]));
    return notes.map((n) => (by_id.has(n.id) ? {...n, color: by_id.get(n.id)} : n));
};
