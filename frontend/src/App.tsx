import {useCallback, useState} from "react";
import Login from "./component/Login.tsx";
import Signup from "./component/Signup.tsx";
import Forgot from "./component/Forgot.tsx";
import Dashboard from "./component/Dashboard.tsx";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") ?? "");
    const [screen, setScreen] = useState<"login" | "signup" | "forgot">("login");
  const [notice, setNotice] = useState("");

  const go = (next: typeof screen, message = "") => {
      setNotice(message);
    setScreen(next);
  };

  const logout = useCallback((old: string | null) => {
      const now = localStorage.getItem("token");
      if (now && now !== old) return;
      localStorage.removeItem("token");
      setToken("");
    setScreen("login");
  }, []);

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
