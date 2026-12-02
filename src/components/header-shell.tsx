"use client";

import { useEffect, useState } from "react";

/** Header that gains a soft shadow and stronger glass once the page is scrolled. */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,box-shadow,border-color] duration-300 ${
        scrolled
          ? "border-line/80 bg-white/80 shadow-[0_8px_30px_-18px_rgb(47_26_163/0.35)] backdrop-blur-xl"
          : "border-transparent bg-white/60 backdrop-blur"
      }`}
    >
      {children}
    </header>
  );
}
