import type {ReactNode} from "react";

type Props = {
    id: string;
    name: string;
    label: string;
    type: string;
    value: string;
    error: string;
    ok?: string;
    autoComplete: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    children?: ReactNode;
};

function Field({id, name, label, type, value, error, ok = "", autoComplete, onChange, onBlur, children}: Props) {
    const message = error || ok;
  return (
    <div className="field">
        <label className="label" htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
        {children}
        <p className={error ? "field-error" : "field-error ok"} id={`${id}-error`}>{message}</p>
    </div>
  );
}
export default Field;
