/**
 * Seed data: 10 sample student profiles (4 Buildemics Researchers), plus two test accounts.
 * All people, schools and projects below are fictional samples.
 *
 *   npx prisma db seed
 *
 * Test accounts (also listed in README):
 *   student: demo@buildemics.test  / buildemics-demo   (empty profile: try the full flow)
 *   admin:   admin@buildemics.test / buildemics-admin  (can mark Buildemics Researchers)
 *
 * If GEMINI_API_KEY is set, semantic-search embeddings are computed too.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { GoogleGenAI } from "@google/genai";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { profileText, toPublic } from "../src/lib/profile";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

type P = { kind: "research" | "project"; title: string; description: string; role?: string; year?: string; mentor?: string; url?: string; skills: string[] };
type S = {
  slug: string;
  name: string;
  headline: string;
  about: string;
  school: string;
  grade: number;
  location: string;
  skills: string[];
  subjects: string[];
  projects: P[];
  links?: { label: string; url: string }[];
  featured?: string; // programme name
  showSchool?: boolean;
};

const students: S[] = [
  {
    slug: "ananya-iyer",
    name: "Ananya Iyer",
    headline: "Grade 11 researcher mapping urban heat islands in Bengaluru with satellite data",
    about:
      "Ananya studies how fast-growing neighbourhoods in Bengaluru trap heat. Working with a PhD mentor in climate science, she combined Landsat surface-temperature data with tree-cover maps to show which wards warm up most, and turned the findings into a short policy brief for her local resident welfare association.",
    school: "Banyan Grove Public School",
    grade: 11,
    location: "Bengaluru, India",
    skills: ["Python", "Google Earth Engine", "Remote sensing", "Data visualisation", "QGIS", "Scientific writing"],
    subjects: ["Climate & Sustainability", "Environmental Science"],
    featured: "Buildemics Research Programme · Summer 2026",
    projects: [
      { kind: "research", title: "Urban heat islands and tree cover across Bengaluru wards", description: "Used ten years of Landsat 8 land-surface temperature data to compare 198 wards. Wards that lost the most tree cover since 2015 warmed fastest, by up to 2.1 °C in summer afternoons. Wrote a 12-page paper and presented a poster at the Buildemics showcase.", role: "Lead researcher", year: "2026", mentor: "PhD mentor in climate science", skills: ["Google Earth Engine", "Python", "Remote sensing"] },
      { kind: "project", title: "Shade Map for school walking routes", description: "Built a simple web map that shows the shadiest walking routes to three schools in Indiranagar, using the heat data from her research.", year: "2026", skills: ["QGIS", "JavaScript"] },
    ],
  },
  {
    slug: "kabir-malhotra",
    name: "Kabir Malhotra",
    headline: "Grade 12 student training small language models to detect misinformation in Hindi",
    about:
      "Kabir works on natural language processing for Indian languages. Under a Buildemics PhD mentor he fine-tuned a compact transformer to flag misleading health claims in Hindi WhatsApp forwards, and documented where the model fails.",
    school: "Ridgeview Senior Secondary School",
    grade: 12,
    location: "New Delhi, India",
    skills: ["Python", "PyTorch", "Hugging Face", "NLP", "Data labelling", "Model evaluation"],
    subjects: ["Artificial Intelligence", "Computer Science"],
    featured: "Buildemics Research Programme · Spring 2026",
    projects: [
      { kind: "research", title: "Detecting health misinformation in Hindi messages with small language models", description: "Built a labelled set of 3,200 Hindi health messages and fine-tuned a multilingual model to classify misleading claims. It reached 0.84 F1 and performed worst on sarcasm and mixed Hindi-English text, which he analysed in detail.", role: "Researcher", year: "2026", mentor: "PhD mentor in computational linguistics", skills: ["PyTorch", "Hugging Face", "NLP"] },
      { kind: "project", title: "School chatbot for exam timetables", description: "A Telegram bot that answers students' timetable and syllabus questions, used by about 400 students at his school.", year: "2025", skills: ["Python", "Telegram API"] },
    ],
  },
  {
    slug: "meera-krishnan",
    name: "Meera Krishnan",
    headline: "Grade 10 biology researcher testing low-cost ways to detect microplastics in lake water",
    about:
      "Meera is interested in freshwater ecosystems. She designed a low-cost Nile-red staining method to count microplastics in samples from three Chennai lakes, guided by a Buildemics mentor in environmental biology.",
    school: "Marina Valley School",
    grade: 10,
    location: "Chennai, India",
    skills: ["Lab methods", "Fluorescence microscopy", "Sampling design", "Excel", "Statistics"],
    subjects: ["Biology", "Environmental Science"],
    featured: "Buildemics Research Programme · Summer 2026",
    projects: [
      { kind: "research", title: "A low-cost method to count microplastics in urban lakes", description: "Adapted Nile-red staining with a phone-camera fluorescence setup costing under ₹2,000. Found 2 to 3 times more particles near storm-water inlets than at lake centres across Chetpet, Velachery and Porur lakes.", role: "Researcher", year: "2026", mentor: "PhD mentor in environmental biology", skills: ["Fluorescence microscopy", "Sampling design"] },
    ],
  },
  {
    slug: "arjun-reddy",
    name: "Arjun Reddy",
    headline: "Grade 9 roboticist building an Arduino arm that sorts recyclables by colour",
    about:
      "Arjun loves building things that move. He designed and 3D-printed a four-axis robotic arm that uses a colour sensor to sort bottle caps and paper, and he leads his school's robotics club.",
    school: "Deccan Heights International School",
    grade: 9,
    location: "Hyderabad, India",
    skills: ["Arduino", "C++", "3D printing", "Fusion 360", "Sensors", "Soldering"],
    subjects: ["Robotics", "Engineering"],
    projects: [
      { kind: "project", title: "Colour-sorting robotic arm for recyclables", description: "A four-axis arm driven by servo motors and an Arduino Uno, with a TCS3200 colour sensor. It sorts items into three bins with about 90% accuracy in good light.", role: "Designer and builder", year: "2026", skills: ["Arduino", "3D printing", "Sensors"] },
      { kind: "project", title: "Robotics club line-follower workshop", description: "Ran a four-week workshop for 25 Grade 6 students who each built a line-following robot.", role: "Club lead", year: "2025", skills: ["Teaching", "Arduino"] },
    ],
  },
  {
    slug: "sara-dsouza",
    name: "Sara D'Souza",
    headline: "Grade 12 student researching sleep, screen time and memory in teenagers",
    about:
      "Sara studies adolescent psychology. With a Buildemics PhD mentor in cognitive neuroscience she ran a two-week sleep-diary study with 60 classmates and tested whether late-night screen use predicts next-day recall.",
    school: "Seaside Convent High School",
    grade: 12,
    location: "Mumbai, India",
    skills: ["Survey design", "R", "Statistics", "Research ethics", "Scientific writing"],
    subjects: ["Psychology", "Neuroscience"],
    featured: "Buildemics Research Programme · Winter 2025",
    projects: [
      { kind: "research", title: "Screen time before bed and next-day memory in teenagers", description: "Designed a consent-based sleep-diary study with 60 participants and a daily word-recall test. Each extra hour of screen use after 11 pm was linked to a small but consistent drop in recall. Wrote up the ethics process and limitations.", role: "Principal investigator", year: "2025–2026", mentor: "PhD mentor in cognitive neuroscience", skills: ["R", "Survey design", "Research ethics"] },
    ],
  },
  {
    slug: "vihaan-gupta",
    name: "Vihaan Gupta",
    headline: "Grade 8 coder who built an app that helps grandparents spot UPI scams",
    about:
      "Vihaan builds apps for his family and neighbours. After his grandmother received a fake payment request, he built a simple app that explains common UPI scam patterns in Hindi and English.",
    school: "Aravalli Learning Academy",
    grade: 8,
    location: "Gurugram, India",
    skills: ["JavaScript", "React Native", "UI design", "Figma"],
    subjects: ["Computer Science", "Design"],
    projects: [
      { kind: "project", title: "ScamSaathi: UPI scam awareness app", description: "A bilingual app with short quizzes on fake payment requests and phishing messages. Tested with 15 grandparents in his housing society and simplified the design after their feedback.", role: "Solo developer", year: "2026", skills: ["React Native", "Figma"] },
    ],
  },
  {
    slug: "ishita-banerjee",
    name: "Ishita Banerjee",
    headline: "Grade 11 student modelling how mangrove loss changes cyclone flooding in the Sundarbans",
    about:
      "Ishita is from Kolkata and cares about coastal communities. She is building a simple flood model to estimate how much storm surge mangrove belts absorb, using public elevation and cyclone-track data.",
    school: "Hooghly Riverside School",
    grade: 11,
    location: "Kolkata, India",
    skills: ["Python", "NumPy", "GIS", "Climate data", "Mathematical modelling"],
    subjects: ["Climate & Sustainability", "Mathematics"],
    projects: [
      { kind: "research", title: "Mangroves as storm-surge buffers in the Sundarbans", description: "An ongoing modelling project comparing simulated flood extents for Cyclone Amphan with and without the 2000-era mangrove belt, using SRTM elevation data.", role: "Independent researcher", year: "2026", skills: ["Python", "GIS", "Mathematical modelling"] },
    ],
  },
  {
    slug: "rohan-nair",
    name: "Rohan Nair",
    headline: "Grade 12 physics researcher measuring light pollution over Kerala with a homemade photometer",
    about:
      "Rohan is an amateur astronomer. With a Buildemics PhD mentor in astrophysics he built a sky-brightness photometer and mapped light pollution across 20 towns in Kerala.",
    school: "Backwaters Vidyalaya",
    grade: 12,
    location: "Kochi, India",
    skills: ["Arduino", "Python", "Astronomy", "Data analysis", "Electronics"],
    subjects: ["Physics", "Astronomy"],
    featured: "Buildemics Research Programme · Summer 2026",
    projects: [
      { kind: "research", title: "Mapping night-sky brightness across Kerala", description: "Built a sky-quality meter using a TSL2591 light sensor and calibrated it against a commercial unit. Measured 20 towns over two months and found sky brightness tracked population density more closely than street-light counts.", role: "Researcher", year: "2026", mentor: "PhD mentor in astrophysics", skills: ["Arduino", "Python", "Electronics"] },
      { kind: "project", title: "School star party", description: "Organised two public stargazing nights with telescopes for 150 students and parents.", year: "2025", skills: ["Event organising"] },
    ],
  },
  {
    slug: "aditi-sharma",
    name: "Aditi Sharma",
    headline: "Grade 10 student analysing why girls drop out of school science streams in Jaipur",
    about:
      "Aditi is interested in education and economics. She surveyed 180 students and 20 parents to understand why fewer girls choose the science stream after Grade 10 in her city.",
    school: "Pink City Girls' School",
    grade: 10,
    location: "Jaipur, India",
    skills: ["Survey design", "Interviewing", "Google Sheets", "Data analysis", "Public speaking"],
    subjects: ["Economics", "Social Sciences"],
    projects: [
      { kind: "research", title: "Who chooses science after Grade 10? A Jaipur survey", description: "Surveyed 180 students and interviewed 20 parents. Cost of coaching classes and travel safety mattered more than marks in the decision. Presented the results at her school's assembly.", role: "Researcher", year: "2026", skills: ["Survey design", "Interviewing"] },
    ],
  },
  {
    slug: "neel-shah",
    name: "Neel Shah",
    headline: "Grade 11 student using machine learning to predict crop disease from leaf photos",
    about:
      "Neel's family farms cotton near Ahmedabad. He trained an image classifier to spot early leaf-curl disease from phone photos and tested it with farmers in his village.",
    school: "Sabarmati Valley School",
    grade: 11,
    location: "Ahmedabad, India",
    skills: ["Python", "TensorFlow", "Computer vision", "Data collection", "Android"],
    subjects: ["Artificial Intelligence", "Biology"],
    projects: [
      { kind: "project", title: "LeafCheck: cotton leaf-curl detector", description: "Collected 1,400 photos of cotton leaves and trained a MobileNet classifier that runs offline on Android. It identified diseased leaves with 88% accuracy in field tests.", role: "Developer", year: "2026", skills: ["TensorFlow", "Computer vision", "Android"] },
      { kind: "research", title: "How lighting affects phone-based plant disease detection", description: "A small study showing that accuracy fell by 15 points in harsh midday light, and that a simple shade card fixed most of the drop.", year: "2026", skills: ["Python", "Experiment design"] },
    ],
  },
];

async function embed(ai: GoogleGenAI | null, text: string): Promise<number[]> {
  if (!ai) return [];
  try {
    const r = await ai.models.embedContent({
      model: process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001",
      contents: text,
      config: { taskType: "RETRIEVAL_DOCUMENT", outputDimensionality: 768 },
    });
    const v = r.embeddings?.[0]?.values ?? [];
    const n = Math.hypot(...v) || 1;
    return v.map((x) => x / n);
  } catch (e) {
    console.warn("  embedding failed:", e instanceof Error ? e.message : e);
    return [];
  }
}

async function main() {
  const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;
  console.log(ai ? "Seeding with embeddings" : "Seeding without embeddings (no GEMINI_API_KEY)");

  const now = Date.now();
  for (const [i, s] of students.entries()) {
    const email = `${s.slug}@example.com`;
    const data = {
      name: s.name,
      headline: s.headline,
      about: s.about,
      school: s.school,
      grade: s.grade,
      location: s.location,
      email,
      skills: s.skills,
      subjects: s.subjects,
      projects: s.projects.map((p) => ({ role: "", year: "", mentor: "", url: "", ...p })),
      links: s.links ?? [],
      consent: true,
      consentAt: new Date(now - i * 86_400_000),
      published: true,
      publishedAt: new Date(now - i * 86_400_000),
      featured: Boolean(s.featured),
      programme: s.featured ?? null,
      showSchool: s.showSchool ?? true,
      showEmail: false,
    };
    const user = await db.user.upsert({
      where: { email },
      update: {},
      create: { email, passwordHash: await bcrypt.hash(`seed-${s.slug}-${now}`, 10) },
    });
    const profile = await db.profile.upsert({
      where: { userId: user.id },
      update: data,
      create: { ...data, userId: user.id, slug: s.slug },
    });
    const embedding = await embed(ai, profileText(toPublic(profile)));
    if (embedding.length) await db.profile.update({ where: { id: profile.id }, data: { embedding } });
    console.log(`  ✓ ${s.name}${s.featured ? " (Buildemics Researcher)" : ""}`);
  }

  for (const [email, password, isAdmin] of [
    ["demo@buildemics.test", "buildemics-demo", false],
    ["admin@buildemics.test", "buildemics-admin", true],
  ] as const) {
    await db.user.upsert({
      where: { email },
      update: { isAdmin },
      create: {
        email,
        isAdmin,
        passwordHash: await bcrypt.hash(password, 10),
        profile: { create: { slug: email.split("@")[0]!.replace(/[^a-z0-9]/g, "-") + "-account", email } },
      },
    });
    console.log(`  ✓ test account ${email}`);
  }
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
