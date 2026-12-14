import type {Note} from "./api";

export type NoteScreen =
    | {type: "list"}
    | {type: "new"}
    | {type: "view"; note: Note}
    | {type: "edit"; note: Note};

export type NoteScreenAction =
    | {type: "open"; note: Note}
    | {type: "edit"; note: Note}
    | {type: "new"}
    | {type: "list"}
    | {type: "back"}
    | {type: "saved"};

export function note_screen_reducer(screen: NoteScreen, action: NoteScreenAction): NoteScreen {
    switch (action.type) {
        case "open":
            return {type: "view", note: action.note};
        case "edit":
            return {type: "edit", note: action.note};
        case "new":
            return {type: "new"};
        case "list":
        case "saved":
            return {type: "list"};
        case "back":
            return screen.type === "edit" ? {type: "view", note: screen.note} : {type: "list"};
    }
}
