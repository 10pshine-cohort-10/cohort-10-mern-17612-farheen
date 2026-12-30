import type {Note} from "./api";

export type ArchiveView = {id: string; archived: boolean};

// GET /api/notes has no archived flag, it comes from GET /api/notes/archived
export const with_archived = (notes: Note[], list: ArchiveView[]) => {
    const by_id = new Map(list.map((a) => [a.id, a.archived]));
    return notes.map((n) => (by_id.has(n.id) ? {...n, archived: by_id.get(n.id)} : n));
};

// the Archive view shows only archived notes; every other view hides them
export const archive_filter = (notes: Note[], show_archived: boolean) => notes.filter((n) => !!n.archived === show_archived);
