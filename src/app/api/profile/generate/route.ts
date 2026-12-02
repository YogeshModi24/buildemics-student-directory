import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { AiUnavailableError, generateProfile, type AiFile } from "@/lib/ai";
import { cleanUrl } from "@/lib/profile";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_TOTAL = 4 * 1024 * 1024; // Vercel functions accept ~4.5 MB request bodies
const ALLOWED = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "text/markdown",
]);

/**
 * POST multipart/form-data: resume (PDF), projectFiles[] (PDF/images/text),
 * notes (text), links (newline-separated URLs).
 * Returns an AI-generated draft for the student to review. Nothing is saved as
 * public here; the draft is stored on the student's private profile.
 * Uploaded files are read in memory and never stored.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Upload is too large or malformed (max 4 MB in total)." }, { status: 413 });
  }

  const files: AiFile[] = [];
  let total = 0;
  for (const entry of [...form.getAll("resume"), ...form.getAll("projectFiles")]) {
    if (!(entry instanceof File) || entry.size === 0) continue;
    const type = entry.type || (entry.name.endsWith(".md") ? "text/markdown" : "");
    if (!ALLOWED.has(type)) {
      return NextResponse.json(
        { error: `${entry.name}: unsupported file type. Use PDF, PNG, JPG, WEBP, TXT or MD.` },
        { status: 400 },
      );
    }
    total += entry.size;
    if (total > MAX_TOTAL) {
      return NextResponse.json({ error: "Files are too large (max 4 MB in total)." }, { status: 413 });
    }
    files.push({ name: entry.name, mimeType: type, data: Buffer.from(await entry.arrayBuffer()) });
  }

  const notes = String(form.get("notes") ?? "").slice(0, 8000);
  const links = String(form.get("links") ?? "")
    .split(/[\s,]+/)
    .map(cleanUrl)
    .filter(Boolean)
    .slice(0, 8);

  if (!files.length && !notes.trim() && !links.length) {
    return NextResponse.json(
      { error: "Add a resume, a project file, a link or a short description first." },
      { status: 400 },
    );
  }

  try {
    const { draft, notes: aiNotes } = await generateProfile({ files, notes, links, accountEmail: user.email });
    await db.profile.update({
      where: { userId: user.id },
      data: {
        ...draft,
        aiNotes,
        aiGeneratedAt: new Date(),
        sourceFiles: [...files.map((f) => f.name), ...links],
      },
    });
    return NextResponse.json({ draft, notes: aiNotes });
  } catch (e) {
    if (e instanceof AiUnavailableError) {
      return NextResponse.json({ error: "AI is not configured on this server (missing GEMINI_API_KEY)." }, { status: 503 });
    }
    console.error("[generate] failed:", e);
    const msg = e instanceof Error ? e.message : String(e);
    const friendly = /quota|429|rate/i.test(msg)
      ? "The AI service is busy right now. Please wait a minute and try again."
      : "The AI could not read these files. Try again, or add a short description instead.";
    return NextResponse.json({ error: friendly }, { status: 502 });
  }
}
