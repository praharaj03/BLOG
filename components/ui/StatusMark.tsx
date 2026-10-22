import "./StatusMark.css";

export function StatusMark({ label = "Loading" }: { label?: string }) {
  return (
    <span className="status-mark" role="status" aria-live="polite">
      <svg className="status-mark__glyph" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <circle className="status-mark__track" cx="12" cy="12" r="9.5" />
        <circle className="status-mark__arc" cx="12" cy="12" r="9.5" />
      </svg>
      <span className="status-mark__label">{label}</span>
    </span>
  );
}
