import {useEffect, type ReactNode} from "react";
import side from "../../images/login-page-side.jpg";

type Props = {
    title: string;
    children: ReactNode;
};

function AuthLayout({title, children}: Props) {
  useEffect(() => {
      document.title = `${title} · Quick Notes`;
  }, [title]);

  return (
    <div className="auth">
      <main className="panel">
        <div className="column">
          <header className="brand-block">
              <p className="brand"><img src="/favicon.svg" alt="" width="28" height="28" />Quick Notes</p>
            <p className="tagline">Write it down. Refine it. Clear what's done.</p>
          </header>
          {children}
        </div>
      </main>
        <figure className="auth-art" aria-hidden="true">
          <img src={side} alt="" width="960" height="1120" decoding="async" fetchPriority="high" />
        </figure>
    </div>
  );
}
export default AuthLayout;
