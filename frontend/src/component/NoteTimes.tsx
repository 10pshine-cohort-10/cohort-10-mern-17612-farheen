import type {Note} from "../api";
import {time_label} from "../note_time.ts";

// created and last updated time, in the user's local time
function NoteTimes({note}: {note: Note}) {
    return (
        <span className="times">
            <span className="meta">Created <time dateTime={note.createdAt}>{time_label(note.createdAt)}</time></span>
            <span className="meta">Updated <time dateTime={note.updatedAt}>{time_label(note.updatedAt)}</time></span>
        </span>
    );
}
export default NoteTimes;
