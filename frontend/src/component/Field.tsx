import {useState, type ReactNode} from "react";

type Props = {
    id: string;
    name: string;
    label: string;
    type: string;
    value: string;
    error: string;
    ok?: string; // green message shown when there is no error, e.g. "Strong password"
    autoComplete: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    children?: ReactNode; // extra UI under the input, e.g. the password strength bar
};

// input with its label and its own message line, read out by screen readers through aria-describedby
// (the input only points at the message line while it has text)
function Field({id, name, label, type, value, error, ok = "", autoComplete, onChange, onBlur, children}: Props) {
    const message = error || ok;
    const [passwordVisible, setPasswordVisible] = useState(false);
    const isPassword = type === "password";
  return (
    <div className="field">
        <label className="label" htmlFor={id}>{label}</label>
      <div className={`field-control${isPassword ? " has-toggle" : ""}`}>
        <input
          id={id}
          name={name}
          type={isPassword && passwordVisible ? "text" : type}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        />
        {isPassword && <button
          className="password-toggle"
          type="button"
          aria-label={passwordVisible ? "Hide password" : "Show password"}
          aria-controls={id}
          aria-pressed={passwordVisible}
          onClick={() => setPasswordVisible((visible) => !visible)}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {passwordVisible && <path d="m3 3 18 18" />}
          </svg>
        </button>}
      </div>
        {children}
        {/* always rendered so its space is reserved and the page does not grow when a message shows */}
        <p className={error ? "field-error" : "field-error ok"} id={`${id}-error`}>{message}</p>
    </div>
  );
}
export default Field;
