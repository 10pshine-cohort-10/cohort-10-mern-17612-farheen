import {db} from "../models/index.ts";

export const save_note = async(data) => db.Note.create(data);
