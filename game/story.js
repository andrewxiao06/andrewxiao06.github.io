// Everything the villagers say. Edit this file to change the story.
export const NPCS = [
  {
    name: "Old Man Orwyn", role: "Village Elder", pos: [-4, 11],
    look: { tunic: 0x7b6a54, legs: 0x5a4a3a, hair: 0xf1efe8, old: true },
    lines: [
      "Hoh! Up at last, sleepyhead? And still in your pajamas...",
      "Listen well. Andrew studies Computer Science at Rutgers, with a minor in Economics. He is expected to graduate in May 2028.",
      "He builds full-stack products and wishes to go deeper into AI engineering.",
      "Speak with all eight of us. Only then will the northern gate open.",
    ],
  },
  {
    name: "Tarlo", role: "Wandering Merchant", pos: [5, 6],
    look: { tunic: 0xd9822b, hat: 0x8a4b12 },
    lines: [
      "In the summer of 2025 Andrew was a Software Engineering Intern at Mad Realities in Manhattan.",
      "He built an SMS chatbot that reached 3,000+ users and raised fan interaction by 40%.",
      "He also cut a dashboard's load time from 5 seconds to 1. I timed it myself!",
    ],
  },
  {
    name: "Lady Mirela", role: "The Matchmaker", pos: [-6, -1],
    look: { tunic: 0xe5648c, hair: 0x8a3b2b, hat: 0xa8325a },
    lines: [
      "Ah, love! Andrew released RU My Valentine, a matchmaking platform for Rutgers students.",
      "More than 2,000 students joined during a seven day sign up.",
      "Questionnaire answers became vectors, and the closest vectors became a match.",
    ],
  },
  {
    name: "Sage Quillan", role: "Keeper of Scrolls", pos: [6, -7],
    look: { tunic: 0x2f9c95, hat: 0x17605c, hair: 0x5b4a8a },
    lines: [
      "Shh... the scrolls are sleeping.",
      "Andrew made Sift, a research assistant that searches about 2,000 arXiv papers and cites its sources.",
      "He also built a model that predicts NBA winners. A fine oracle indeed.",
    ],
  },
  {
    name: "Warden Aldo", role: "Keeper of the Courts", pos: [-5, -13],
    look: { tunic: 0xf2f2f2, hat: 0x2b2b2b },
    lines: [
      "Andrew managed a badminton club in New Jersey and organized a tournament with 200+ players.",
      "Then he built ShuttleRank, a rating app with its own Glicko-2 engine.",
      "A warning: if a shuttlecock flies at you, SWING AT IT. Send it right back.",
    ],
  },
  {
    name: "Auntie Berrin", role: "The Innkeeper", pos: [5, -19],
    look: { tunic: 0x6fae45, hat: 0xffffff, hair: 0x9a5a2a },
    lines: [
      "Can't read my menu? Andrew's Menu Translator snaps a photo and explains each dish.",
      "He also made a Fitness Tracker for weekly workouts and nutrition goals.",
      "And TFTMonitor, which shuts the game when your playtime is up. Cruel but fair.",
    ],
  },
  {
    name: "Gruno", role: "The Blacksmith", pos: [-5, -25],
    look: { tunic: 0x8b8f99, legs: 0x3c3f47, hair: 0x2a2a2a, beard: 0x2a2a2a },
    lines: [
      "His weapons: Python, JavaScript, TypeScript, SQL and Java.",
      "His armor: React, React Native, Next.js, FastAPI and Tailwind CSS.",
      "In his pack: Git, Docker, Node.js, AWS, PostgreSQL, Redis, PyTorch and scikit-learn.",
    ],
  },
  {
    name: "Lookout Fenna", role: "Watcher of the Gate", pos: [4, -31],
    look: { tunic: 0xb5513b, hat: 0x2f6b34, hair: 0xd9a441 },
    lines: [
      "Beyond the gate waits Andrew himself. He does NOT go easy.",
      "White flash: you can block it. Raise your shield at the last instant to stagger him. Heavy blows crack a shield held too long.",
      "Red flash: you cannot block. Roll away or jump!",
      "He guards his front. Strike after he commits, or get behind him.",
    ],
  },
];

export const BOSS_INTRO = [
  "So you talked to everyone. You know all about me now.",
  "But knowing my resume and beating me are two different things.",
  "Nice pajamas. Draw your sword!",
];
