import { CircleCheck, CircleX } from "lucide-react";
import type { ReactNode } from "react";

export function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="card animate-rise p-6">
      <header className="mb-5">
        <h2 className="text-xl font-bold">{title}</h2>
        {note && <p className="text-sm text-espresso/70">{note}</p>}
      </header>
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="font-semibold">{label}</span>
      {children}
      {hint && <span className="text-sm text-espresso/70">{hint}</span>}
    </label>
  );
}

// "Saved" in green or the error in red, under a form
export function FormMessage({
  saved,
  error,
}: {
  saved?: string;
  error?: string;
}) {
  if (error) {
    return (
      <p
        className="flex animate-shake items-center gap-2 text-danger"
        role="alert"
      >
        <CircleX size={18} aria-hidden />
        {error}
      </p>
    );
  }
  if (saved) {
    return (
      <p
        className="flex animate-pop items-center gap-2 font-semibold text-success"
        role="status"
      >
        <CircleCheck size={18} aria-hidden />
        {saved}
      </p>
    );
  }
  return null;
}
