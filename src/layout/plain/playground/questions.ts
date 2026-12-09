import projects from "@/data/projects.json";

export type Option = { label: string; example?: string; muted?: boolean };
export type Country = { code: string; name: string };
export type Question = {
  id: string;
  prompt: string;
  options: Option[];
  answer: string;
  explanation: string;
  clue?: string;
  country?: Country;
  project?: { name: string; anchor: string };
};

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// These flags render locally, including when the country API and flag CDN are unavailable.
export const localFlags: Record<string, { art: string; clue: string; ratio?: number }> = {
  ng: { art: "linear-gradient(90deg,#008753 33.33%,white 33.33% 66.67%,#008753 66.67%)", clue: "Three vertical stripes: green, white, green.", ratio: 2 },
  jp: { art: "radial-gradient(circle closest-side,#bc002d 60%,white 60%)", clue: "One red circle centered on a white field." },
  ua: { art: "linear-gradient(#0057b7 50%,#ffd700 50%)", clue: "Two horizontal stripes: blue above yellow." },
  it: { art: "linear-gradient(90deg,#009246 33.33%,white 33.33% 66.67%,#ce2b37 66.67%)", clue: "Three vertical stripes: green, white, and red, with no emblem." },
  de: { art: "linear-gradient(black 33.33%,#dd0000 33.33% 66.67%,#ffce00 66.67%)", clue: "Three horizontal stripes: black, red, and gold.", ratio: 5 / 3 },
  fr: { art: "linear-gradient(90deg,#000091 33.33%,white 33.33% 66.67%,#e1000f 66.67%)", clue: "Three vertical stripes: blue, white, and red." },
  pl: { art: "linear-gradient(white 50%,#dc143c 50%)", clue: "Two horizontal stripes: white above red.", ratio: 8 / 5 },
  id: { art: "linear-gradient(#ce1126 50%,white 50%)", clue: "A 3:2 flag with red above white." },
  ie: { art: "linear-gradient(90deg,#169b62 33.33%,white 33.33% 66.67%,#ff883e 66.67%)", clue: "Three vertical stripes: green, white, and orange.", ratio: 2 },
  nl: { art: "linear-gradient(#ae1c28 33.33%,white 33.33% 66.67%,#21468b 66.67%)", clue: "Three horizontal stripes: red, white, and blue." },
};

export const starterCountries: Country[] = [
  { code: "ng", name: "Nigeria" }, { code: "jp", name: "Japan" },
  { code: "ua", name: "Ukraine" }, { code: "it", name: "Italy" },
  { code: "de", name: "Germany" }, { code: "fr", name: "France" },
  { code: "pl", name: "Poland" }, { code: "id", name: "Indonesia" },
  { code: "ie", name: "Ireland" }, { code: "nl", name: "Netherlands" },
];

export function flagQuestion(country: Country, choices: Country[]): Question {
  return {
    id: country.code,
    country,
    prompt: "Which country flies this flag?",
    options: choices.map(({ name }) => ({ label: name })),
    answer: country.name,
    explanation: `That’s the flag of ${country.name}.`,
  };
}

export const starterFlags = starterCountries.slice(0, 5).map((country, index) => {
  const choices = [country, ...starterCountries.slice(index + 1, index + 4)];
  // Keep the server and initial client render identical.
  choices.push(...choices.splice(0, index % 4));
  return flagQuestion(country, choices);
});

const projectQuestions: Question[] = projects.filter(({ description, name }) =>
  description && name !== "Personal Portfolio",
).map((project) => ({
  id: project.image,
  prompt: "Which project fits this clue?",
  clue: project.description,
  options: [],
  answer: project.name,
  explanation: `The project is ${project.name}.`,
  project: { name: project.name, anchor: `#project-${project.image}` },
}));

export function projectQuestion(question: Question, random: boolean): Question {
  const others = projectQuestions.filter(({ id }) => id !== question.id);
  const choices = [question, ...(random ? shuffle(others) : others).slice(0, 3)];
  return { ...question, options: (random ? shuffle(choices) : choices).map(({ answer }) => ({ label: answer })) };
}

export { projectQuestions };

const contrast = ["Your changes were saved.", "Your reservation is confirmed.", "Payment received."].map((message, index) => ({
  id: `contrast-${index}`,
  prompt: "Which version makes the confirmation harder to read?",
  options: [
    { label: "Dark text on white", example: message },
    { label: "Pale gray text on white", example: message, muted: true },
  ],
  answer: "Pale gray text on white",
  explanation: "Low contrast makes text harder to read, especially for visitors with low vision.",
}));

const labels = ["Email address", "Phone number", "Delivery address"].map((field, index) => ({
  id: `label-${index}`,
  prompt: `Which ${field.toLowerCase()} field loses its visible label as you type?`,
  options: [
    { label: "Always-visible label", example: `${field} above the field` },
    { label: "Placeholder only", example: `${field} inside the empty field` },
  ],
  answer: "Placeholder only",
  explanation: "A visible label stays available once someone starts typing.",
}));

const errors = [
  { input: "a valid email address", helpful: "Enter an email like name@example.com." },
  { input: "a date in day/month/year format", helpful: "Enter a date in DD/MM/YYYY format." },
  { input: "a password of at least 12 characters", helpful: "Use at least 12 characters." },
].map(({ input, helpful }, index) => ({
  id: `error-${index}`,
  prompt: `The form needs ${input}. Which message leaves the fix unclear?`,
  options: [{ label: "Invalid input." }, { label: helpful }],
  answer: "Invalid input.",
  explanation: "An actionable error identifies the problem and tells people how to fix it.",
}));

export const designQuestions: Question[] = [
  contrast[0], labels[0], errors[0], ...contrast.slice(1), ...labels.slice(1), ...errors.slice(1),
  {
    id: "focus",
    prompt: "Which styling makes it harder for keyboard users to see where they are?",
    options: [{ label: "Show a focus ring on the active control" }, { label: "Remove the focus ring and provide no replacement" }],
    answer: "Remove the focus ring and provide no replacement",
    explanation: "A visible focus indicator shows where the next key press will act.",
  },
  {
    id: "error-color",
    prompt: "Which error treatment relies on color alone?",
    options: [{ label: "Red border only" }, { label: "Red border plus an error message" }],
    answer: "Red border only",
    explanation: "An error message identifies the problem even when someone cannot distinguish the border color.",
  },
  {
    id: "motion",
    prompt: "Which version disregards a visitor’s reduced-motion setting?",
    options: [{ label: "Show a still image when reduced motion is requested" }, { label: "Autoplay the same animation for everyone" }],
    answer: "Autoplay the same animation for everyone",
    explanation: "A still image lets people who prefer reduced motion see the content without the animation.",
  },
];
