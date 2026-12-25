"use client";

import { useSyncExternalStore } from "react";
import { formatTipOff } from "@/lib/time";

const subscribe = () => () => {};

/** Renders UTC on the server, then the visitor's own time zone. */
export function LocalTime({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () => formatTipOff(iso),
    () => formatTipOff(iso, "UTC"),
  );
  return <time dateTime={iso}>{text}</time>;
}
