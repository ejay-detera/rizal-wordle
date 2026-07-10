import { VALID_WORDS } from "./validWords";

export const RIZAL_WORDS = [
  "RIZAL", "LUZON", "NOVEL", "WRITE", "POEMS", "EXILE", "TRIAL", "DEATH", "SHOOT", "GUARD",
  "MARCH", "LAMPS", "VERSE", "STORY", "SPAIN", "PARIS", "ELIAS", "MARIA", "CLARA", "FRIAR",
  "FAITH", "REBEL", "ARMED", "UNITE", "UNITY", "HONOR", "BRAVE", "PROUD", "NOBLE", "TRUTH",
  "LIGHT", "TORCH", "FLAME", "FLAGS", "BLOOD", "TEARS", "GRIEF", "MOURN", "CELLS", "IRONS",
  "CHAIN", "BOUND", "GUILT", "JUDGE", "COURT", "PENAL", "LEGAL", "ARGUE", "SPEAK", "WORDS",
  "PAPER", "NIGHT", "DAWNS", "FIELD", "SQUAD", "RIFLE", "AIMED", "SHOTS", "FALLS", "TURNS",
  "FACED", "CROWD", "WATCH", "GRAVE", "TOMBS", "RELIC", "PLAZA", "PARKS", "IDEAS", "IDEAL",
  "YOUTH", "STUDY", "LEARN", "TEACH", "MEDIC", "OPTIC", "HEART", "VOICE", "QUILL", "PROSE",
  "GENRE", "THEME", "ADIOS", "FINAL", "LASTS", "HIDES", "FLASK", "STOVE", "WALLS", "GATES",
  "ROADS", "STEPS", "PRINT", "BRASS", "MARKS", "TRAIL", "PATHS", "WALKS", "BOOKS", "MYTHS"
];

export function getRandomWord(): string {
  const randomIndex = Math.floor(Math.random() * RIZAL_WORDS.length);
  return RIZAL_WORDS[randomIndex];
}

export function isValidWord(word: string): boolean {
  // O(1) lookup against the bundled 7,800+ word list — no network call needed.
  // Also accepts Rizal-specific words that may not be in the standard list.
  const upper = word.toUpperCase();
  return VALID_WORDS.has(upper) || RIZAL_WORDS.includes(upper);
}
