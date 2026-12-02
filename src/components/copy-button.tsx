"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        done ? "bg-green-600 text-white" : "bg-white text-spark ring-1 ring-spark/20 hover:ring-spark"
      }`}
    >
      {done ? "✓ Copied" : label}
    </button>
  );
}
