"use client";

/** A text to copy by hand, where the browser can't copy it: it is all selected when tapped. */
export function CopyField({ id, label, text }: { id: string; label: string; text: string }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} className="copy" readOnly value={text} onFocus={(event) => event.target.select()} />
    </div>
  );
}
