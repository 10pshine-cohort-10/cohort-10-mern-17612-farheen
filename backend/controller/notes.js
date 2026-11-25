import log from "../config/log.js";
import * as notes from "../services/notes.js";

const show = (n) => ({id: n.id, title: n.title, content: n.content, createdAt: n.createdAt, updatedAt: n.updatedAt});

export const new_note = async(req, res) => {
    const {title, content} = req.body ?? {};
    const note = await notes.add_note(req.user.id, title, content);
    log.info({userId: req.user.id, noteId: note.id}, "Note created");
    res.status(201).json(show(note));
};
