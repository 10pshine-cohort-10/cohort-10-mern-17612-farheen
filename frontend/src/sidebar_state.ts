// remembers if the sidebar is minimized. Storage can be missing or throw (private mode, blocked site data),
// then the sidebar just starts expanded and the choice is not kept.
const key = "sidebar-collapsed";

type Store = Pick<Storage, "getItem" | "setItem">;

export function read_collapsed(store?: Store): boolean {
    try {
        // looked up inside try: reading localStorage itself can throw when site data is blocked
        return (store ?? globalThis.localStorage)?.getItem(key) === "1";
    }
    catch {
        return false;
    }
}

export function save_collapsed(collapsed: boolean, store?: Store): void {
    try {
        (store ?? globalThis.localStorage)?.setItem(key, collapsed ? "1" : "0");
    }
    catch {
        // not saved; the sidebar still works for this visit
    }
}
