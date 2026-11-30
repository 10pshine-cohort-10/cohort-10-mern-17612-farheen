import {db} from "../models/index.ts";
import type {note_data} from "../types/index.ts";

export const save_note = async(data: note_data) => db.Note.create(data);