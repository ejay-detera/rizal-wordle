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
  return RIZAL_WORDS.includes(word.toUpperCase());
}
