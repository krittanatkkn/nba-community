"use client";

import { useSyncExternalStore } from "react";
import { updatedAgo } from "@/lib/time";

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 30_000);
  return () => clearInterval(timer);
}

export function UpdatedAgo({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () => updatedAgo(iso, Date.now()),
    () => null,
  );
  return <time dateTime={iso}>{text ?? "Update time loading"}</time>;
}
