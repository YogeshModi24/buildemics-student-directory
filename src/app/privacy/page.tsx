import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy and consent",
  description: "How the Buildemics Student Directory handles consent, privacy and student data.",
};

const points: [string, string][] = [
  ["Opt-in only", "A profile appears in the directory only after the student turns on “Show my profile in the Buildemics public directory” and publishes their card. Both are off by default."],
  ["Off at any time", "Turning consent off removes the profile from the directory, its page, search, the sitemap and llms.txt immediately. Students can also delete all their profile data."],
  ["You choose each field", "School, grade, city and contact email can each be hidden. Hidden fields are removed on the server, so they never reach the page, the structured data, search or llms.txt. Email is hidden by default."],
  ["Files are not stored", "Uploaded resumes and project files are read once by the AI to draft the card and then discarded. Only the card the student approves is saved."],
  ["The student has the final say", "The AI only drafts. Students review and edit every field before anything is published, and the AI is told never to invent facts or include phone numbers, addresses or dates of birth."],
  ["No photos", "Profiles use initials instead of photos because many students are minors."],
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Privacy and consent</h1>
      <p className="mt-3 text-lg text-muted">Students in this directory are in grades 6 to 12. Here is how we keep them in control.</p>
      <dl className="mt-8 space-y-4">
        {points.map(([t, d]) => (
          <div key={t} className="card p-5">
            <dt className="font-semibold">{t}</dt>
            <dd className="mt-1.5 text-ink/80">{d}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
