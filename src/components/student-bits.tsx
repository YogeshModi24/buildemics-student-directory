import { initials } from "@/lib/profile";

// Deterministic, on-brand avatar gradient per student (no photos: many students are minors).
const GRADIENTS = [
  ["#BA8CEE", "#5C1FD0"],
  ["#5C1FD0", "#2F1AA3"],
  ["#D9C2F7", "#7B4BE0"],
  ["#8E6CF0", "#2F1AA3"],
  ["#C9A8F2", "#4A22B8"],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({ name, seed, size = 56 }: { name: string; seed: string; size?: number }) {
  const [a, b] = GRADIENTS[hash(seed) % GRADIENTS.length]!;
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-2xl font-semibold text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `linear-gradient(135deg, ${a}, ${b})`,
      }}
    >
      {initials(name)}
    </span>
  );
}

export function ResearcherBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-spark to-deep px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white uppercase shadow-sm"
      title="Completed a Buildemics research programme with a PhD mentor"
    >
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
        <path d="M10 1.5l2.1 2.3 3.1-.4.6 3.1 2.7 1.6-1.4 2.9 1.4 2.9-2.7 1.6-.6 3.1-3.1-.4L10 20.5l-2.1-2.3-3.1.4-.6-3.1-2.7-1.6 1.4-2.9L1.5 8.1l2.7-1.6.6-3.1 3.1.4L10 1.5zm-1.2 11.8l5-5-1.2-1.2-3.8 3.8-1.9-1.9-1.2 1.2 3.1 3.1z" />
      </svg>
      {compact ? "Researcher" : "Buildemics Researcher"}
    </span>
  );
}
