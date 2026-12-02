# Buildemics Student Directory

**Live:** https://buildemics-student-directory-tau.vercel.app

A public, searchable directory of school students and the research and projects they have built. A student logs in, gives consent, uploads a resume or projects, and Gemini turns it into an editable profile card that appears in the directory.

**Stack:** Next.js 16 (App Router, server components), Postgres + Prisma 7, Google Gemini (generation + embeddings), Tailwind CSS 4, deployed on Vercel.

## Test logins

| Role | Email | Password |
| --- | --- | --- |
| Student (empty profile, try the full flow) | `demo@buildemics.test` | `buildemics-demo` |
| Admin (mark Buildemics Researchers) | `admin@buildemics.test` | `buildemics-admin` |

Open signup also works at `/signup`. A messy sample resume for testing is in [`test-files/messy-resume-sample.pdf`](test-files/messy-resume-sample.pdf).

## The flow

1. **Log in**: email + password (bcrypt hashes, signed HTTP-only JWT cookie).
2. **Consent**: an explicit switch, "Show my profile in the Buildemics public directory". Off by default; turning it off hides the profile everywhere immediately.
3. **Upload**: resume PDF, up to 5 project files (PDF, images, text), project links, and/or a free-text description.
4. **AI builds the card**: Gemini reads the files natively (including scanned and two-column PDFs) and returns JSON that matches a strict schema: name, school, grade, headline, about, skills, subjects, research and projects, links. Links are fetched (with SSRF guards) to add context.
5. **Review**: every field is editable (projects can be reordered, added or removed). The AI also returns notes such as "Grade not found, please add it" that are shown to the student.
6. **Publish**: the card goes into the directory and gets its own URL, `/students/<name>`.
7. **Browse**: anyone can search and filter by subject, skill, grade or type of work without logging in.

## AI quality: how messy resumes are handled

- Structured output against a JSON schema, then validation and normalisation on the server (deduplicated skills, cleaned URLs, grade from 1 to 12, fixed subject vocabulary).
- The prompt says: use only facts in the materials, leave unknown fields blank and add a note, merge duplicates, classify research and projects honestly, and never include phone numbers, addresses or dates of birth (students are minors).
- Resume text is treated as data, so prompt injection ("ignore previous instructions…") is ignored. This was tested with the sample resume.
- If a Gemini model is overloaded (503) or rate-limited (429), the server retries and falls back through several Flash models.
- Uploaded files are processed in memory and never stored.

## LLM indexing (what AI search engines can read)

The brief's minimum, plus extras:

- **Server-rendered pages**: the directory and every profile are rendered on the server, so crawlers see the full content without JavaScript.
- **Clean, stable URLs**: `/students/ananya-iyer`. The slug is fixed the first time a profile is published, so links do not break later.
- **schema.org JSON-LD**: each profile has a `ProfilePage` whose `mainEntity` is a `Person` (`knowsAbout`, `affiliation`, `homeLocation`, `sameAs`, and for featured students `award` and `ProgramMembership`). Each research item or project is a `CreativeWork` with the student as `creator`. There is also a `BreadcrumbList`. The directory has `CollectionPage` + `ItemList` + `Organization`.
- **`/sitemap.xml`**: only public profiles, with real `lastmod` dates.
- **`/llms.txt`**: a Markdown index with researchers first and a one-line summary for each student.
- Extras:
  - **`/llms-full.txt`**: the full text of every profile in one file.
  - **Markdown version of each profile** at `/students/<slug>.md`, linked from the page with `<link rel="alternate" type="text/markdown">`.
  - **`robots.txt`** that explicitly welcomes GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot, Google-Extended and others, and keeps `/profile`, `/admin` and `/api` out.
  - A **"Cite this profile"** block and a visible last-updated date, so assistants have a citation string.
  - Canonical URLs, Open Graph and Twitter metadata, and a generated **Open Graph image** for each profile.
  - Private pages send `noindex` (`X-Robots-Tag`).
- **Privacy is enforced in one place**: every public surface (page, JSON-LD, Markdown, llms.txt, sitemap, search, OG image) is built from `toPublic()`, which removes hidden fields. Hiding a profile removes it from all of them on the next request.

## Featured students

Admins (emails in `ADMIN_EMAILS`) get `/admin`, where they can mark a student as a **Buildemics Researcher** and name their programme. Researchers get a badge, are shown first in the directory in their own section, are listed first in llms.txt, and have `award` and `ProgramMembership` in their structured data.

## Nice-to-haves included

- **Semantic search**: Gemini embeddings (`gemini-embedding-001`, 768 dimensions) of the public profile text, blended with keyword matching. For example, "students who did climate research" returns the climate students. The cutoff adapts to each query so vague searches do not match everyone.
- **Privacy per field**: school, grade, city and email can each be hidden. Email is hidden by default.
- **Share button** (copy link, LinkedIn, WhatsApp, X, email, and the native share sheet on phones) and an **Open Graph image** for each profile.
- **Seed data**: 10 fictional students (5 Buildemics Researchers) across different subjects.
- Profiles use initials instead of photos, because the students are minors. Students can also delete all their profile data.

## Run locally

```bash
npm install
npx prisma dev -n buildemics --detach   # local Postgres; copy its TCP URL into DATABASE_URL
cp .env.example .env                    # then fill in the values
npx prisma migrate dev
npx prisma db seed
npm run dev
```

## Project map

- `prisma/schema.prisma`: `User` and `Profile` (consent, publish, featured, privacy flags, embedding)
- `src/lib/ai.ts`: Gemini prompt, JSON schema, normalisation, model fallback, embeddings, link fetching
- `src/lib/profile.ts`: Zod schemas, subject list, `toPublic()` privacy filter
- `src/lib/search.ts`: hybrid semantic and keyword search, plus filter options
- `src/lib/public-data.ts`: JSON-LD and Markdown builders
- `src/app/actions/*`: server actions (auth, consent, save, publish, admin flag)
- `src/app/api/profile/generate`: upload endpoint that runs the AI
- `src/app/{sitemap,robots}.ts`, `src/app/llms.txt`, `src/app/llms-full.txt`, `src/app/api/md`: indexing endpoints
- `src/components/profile-studio.tsx`: the student's consent, upload, edit and publish screen
