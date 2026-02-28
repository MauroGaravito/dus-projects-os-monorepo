import { KeyboardEvent, ReactNode } from "react";

interface PanelProps {
  title?: string;
  children: ReactNode;
  variant?: "glass" | "solid";
  onClick?: () => void;
  interactive?: boolean;
  className?: string;
}

export function Panel({ title, children, variant = "glass", onClick, interactive, className }: PanelProps) {
  const baseClass = variant === "solid" ? "panel panel--solid" : "panel";
  const interactiveClass = interactive ? "panel--interactive" : "";
  const combinedClass = [baseClass, interactiveClass, className].filter(Boolean).join(" ");
  const isClickable = Boolean(onClick);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!onClick) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <section
      className={combinedClass}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
    >
      {title ? <div className="stat-label">{title}</div> : null}
      {children}
    </section>
  );
}
