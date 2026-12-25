import type { ReactNode } from "react";

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-card p-5">
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-2 text-muted">{children}</div>
    </div>
  );
}
