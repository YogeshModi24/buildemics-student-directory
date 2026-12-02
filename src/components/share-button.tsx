"use client";

import { useState } from "react";

export function ShareButton({ url, title }: { url: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* cancelled: fall back to the menu */
      }
    }
    setOpen((o) => !o);
  }

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const enc = encodeURIComponent;
  const targets = [
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`],
    ["WhatsApp", `https://wa.me/?text=${enc(`${title} ${url}`)}`],
    ["X", `https://x.com/intent/post?text=${enc(title)}&url=${enc(url)}`],
    ["Email", `mailto:?subject=${enc(title)}&body=${enc(url)}`],
  ];

  return (
    <div className="relative">
      <button type="button" onClick={share} className="btn-outline" aria-expanded={open} aria-haspopup="menu">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M10 3v10M6 7l4-4 4 4M4 12v3a2 2 0 002 2h8a2 2 0 002-2v-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Share
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-2 w-52 rounded-2xl border border-line bg-white p-1.5 shadow-xl shadow-ink/10">
          <button role="menuitem" type="button" onClick={copy} className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-lavender">
            {copied ? "Link copied ✓" : "Copy link"}
          </button>
          {targets.map(([label, href]) => (
            <a key={label} role="menuitem" href={href} target="_blank" rel="noopener noreferrer" className="block rounded-xl px-3 py-2 text-sm hover:bg-lavender">
              Share on {label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
