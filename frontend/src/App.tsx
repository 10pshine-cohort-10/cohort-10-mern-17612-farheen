import {useCallback, useEffect, useState} from "react";
import Login from "./component/Login.tsx";
import Signup from "./component/Signup.tsx";
import Forgot from "./component/Forgot.tsx";
import Dashboard from "./component/Dashboard.tsx";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") ?? "");
    const [screen, setScreen] = useState<"login" | "signup" | "forgot">("login");
  const [notice, setNotice] = useState(""); // e.g. "Account created" shown on the sign in screen

  const go = (next: typeof screen, message = "") => {
      setNotice(message);
    setScreen(next);
  };

  // stable function, so Success does not re-run its /api/me request on every render.
  // old = the token the finished request was sent with. If a different token is stored, the user signed in
  // again since, so keep that session; if none is stored (e.g. another tab logged out), still clear this screen.
  // Every failed request with an old token ends here too, so the message defaults to the expired one; Log out passes "".
  const logout = useCallback((old: string | null, message = "Your session expired. Please sign in again.") => {
      const now = localStorage.getItem("token");
      if (now && now !== old) return;
      localStorage.removeItem("token");
      setToken("");
      setNotice(message);
    setScreen("login");
  }, []);

  // tabs share one token. If another tab signs in, this one would save the old user's data under the new account, so start over
  useEffect(() => {
      const other_tab = (e: StorageEvent) => {
          if (e.key === "token" && e.newValue && e.newValue !== token) window.location.reload();
      };
      window.addEventListener("storage", other_tab);
      return () => window.removeEventListener("storage", other_tab);
  }, [token]);

  if (token) {
      return <Dashboard onLogout={logout} />;
  }
  if (screen === "signup") {
      return <Signup goLogin={(message) => go("login", message)} />;
  }
  if (screen === "forgot") {
      return <Forgot goLogin={() => go("login")} />;
  }
  return (
    <Login
      notice={notice}
      onLogin={() => setToken(localStorage.getItem("token") ?? "")}
      goSignup={() => go("signup")}
      goForgot={() => go("forgot")}
    />
  );
}
export default App;
