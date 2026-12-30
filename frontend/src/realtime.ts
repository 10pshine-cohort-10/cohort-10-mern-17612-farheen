import {io} from "socket.io-client";
import {api} from "./api";

// calls on_change shortly after this user's notes change in any tab or device; returns the stop function
export function watch_notes(on_change: () => void): () => void {
    const socket = io(api.defaults.baseURL, {auth: (send) => send({token: localStorage.getItem("token")})});
    let timer = 0;
    // one save can be several requests, so wait for the last of them
    const soon = () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(on_change, 300);
    };
    socket.on("notes:changed", soon);
    socket.io.on("reconnect", soon); // changes made while offline were missed
    return () => {
        window.clearTimeout(timer);
        socket.close();
    };
}
