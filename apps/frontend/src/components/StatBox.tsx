import { KeyboardEvent, ReactNode } from "react";

interface StatBoxProps {
  label: string;
  value: string;
  meta?: string;
  accent?: "info" | "success" | "warning" | "danger";
  children?: ReactNode;
  onClick?: () => void;
  interactive?: boolean;
}

export function StatBox({ label, value, meta, accent = "info", children, onClick, interactive }: StatBoxProps) {
  const isClickable = Boolean(onClick);
  const interactiveClass = interactive || isClickable ? "stat-card--interactive" : "";

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <div
      className={`stat-card action-item--${accent} ${interactiveClass}`.trim()}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
    >
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {meta ? <div className="stat-meta">{meta}</div> : null}
      {children}
    </div>
  );
}
