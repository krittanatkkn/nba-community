"use client";

import { Notice } from "@/components/notice";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Notice title="This page didn't load">
      <p>Something went wrong on our side. Try again in a moment.</p>
      <button type="button" onClick={reset} className="button mt-4">
        Try again
      </button>
    </Notice>
  );
}
