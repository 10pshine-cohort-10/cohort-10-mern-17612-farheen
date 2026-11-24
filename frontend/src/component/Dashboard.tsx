import {useEffect, useState} from "react";
import {api, error_message, error_status} from "../api";
import Logo from "./Logo.tsx";

type User = {id: string; name: string; email: string};

type Props = {
    onLogout: (old: string | null) => void;
};

function Dashboard({onLogout}: Props) {
    const [user, setUser] = useState<User | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
      document.title = "Dashboard · Quick Notes";
  }, []);

  useEffect(() => {
      let live = true;
      const mine = localStorage.getItem("token");
    api.get<User>("/api/me")
        .then((res) => { if (live) setUser(res.data); })
      .catch((err) => {
          if (!live) return;
          if (error_status(err) === 401) onLogout(mine);
          else setMsg(error_message(err));
      });
      return () => { live = false; };
  }, [onLogout]);

  async function logout() {
      const mine = localStorage.getItem("token");
      try {
        await api.post("/api/logout");
      }
    catch {
    }
      onLogout(mine);
  }

  return (
    <div className="dash">
      <header className="topbar">
        <Logo height={32} />
        <div className="topbar-user">
            {user && <span className="who" title={user.email}>{user.name}</span>}
          <button className="btn" type="button" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="dash-main">
        <h1 className="display">{user ? `Welcome, ${user.name}` : "Welcome"}</h1>
          {!user && !msg && <p className="lead" role="status">Checking your session...</p>}
        {msg && <p className="error" role="alert">{msg}</p>}
          {user && <p className="lead">This is your dashboard. Your notes will show up here.</p>}
      </main>
    </div>
  );
}
export default Dashboard;
