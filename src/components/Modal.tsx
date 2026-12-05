import { useEffect, useId, type ReactNode } from "react";

/** Renders a consistent, keyboard-dismissible dialog above the protected workspace. */
export function Modal({
  children,
  onClose,
  title,
}: {
  children: ReactNode;
  onClose: () => void;
  title: string;
}) {
  /** Generates a unique relationship between each dialog title and its dialog. */
  const headingId = useId();

  /** Lets people dismiss non-destructive dialogs with the expected Escape key. */
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        aria-labelledby={headingId}
        aria-modal="true"
        className="modal-card"
        role="dialog"
      >
        <div className="modal-heading">
          <h3 id={headingId}>{title}</h3>
          <button
            aria-label={`Close ${title}`}
            className="secondary-button"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
