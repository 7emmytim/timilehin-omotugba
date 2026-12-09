import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Accent, SectionTitle, WRAP } from "../shared";
import {
  designQuestions, flagQuestion, localFlags, projectQuestion, projectQuestions,
  shuffle, starterCountries, type Country, type Question,
} from "./questions";

const games = [
  { id: "flags", label: "Guess the flag" },
  { id: "projects", label: "Guess the project" },
  { id: "design", label: "Spot the UI bug" },
] as const;

type Game = (typeof games)[number]["id"];

const actionClass = "inline-flex min-h-11 items-center rounded-full bg-leaf px-4 py-2 text-sm font-semibold text-white hover:bg-leaf/90 disabled:opacity-70";

function FlagArt({ country, onLoad, onError }: { country: Country; onLoad: () => void; onError: () => void }) {
  const local = localFlags[country.code];
  if (local) {
    return (
      <div
        role="img"
        aria-label={local.clue}
        className="w-full max-w-56 shadow-md"
        style={{ background: local.art, aspectRatio: local.ratio ?? 1.5 }}
      />
    );
  }

  return (
    <Image
      unoptimized
      src={`https://flagcdn.com/w320/${country.code}.png`}
      alt="Flag to identify"
      width={320}
      height={220}
      loading="eager"
      className="h-auto max-h-44 w-auto max-w-full object-contain drop-shadow-md"
      onLoad={onLoad}
      onError={onError}
    />
  );
}

function nextQuestions<T extends { id: string }>(pool: T[], seen: Set<string>, count: number) {
  const fresh = shuffle(pool.filter(({ id }) => !seen.has(id)));
  if (fresh.length >= count) return fresh.slice(0, count);

  seen.clear();
  const selected = new Set(fresh.map(({ id }) => id));
  return [...fresh, ...shuffle(pool.filter(({ id }) => !selected.has(id)))].slice(0, count);
}

function Quiz({ game, active }: { game: Game; active: boolean }) {
  const [round, setRound] = useState<Question[]>([]);
  const [position, setPosition] = useState(0);
  const [selected, setSelected] = useState<string>();
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadedFlag, setLoadedFlag] = useState<string>();
  const seen = useRef(new Set<string>());
  const cachedCountries = useRef<Country[]>(null);
  const flagsUnavailable = useRef(false);
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const question = round[position];
  const answered = selected !== undefined;
  const waitingForFlag = question?.country && !localFlags[question.id] && loadedFlag !== question.id;
  const gameLabel = games.find(({ id }) => id === game)?.label;
  const visual = game !== "design";

  const focusHeading = useCallback(() => {
    requestAnimationFrame(() => {
      if (!heading.current?.closest("[hidden]")) heading.current?.focus();
    });
  }, []);

  function choose(answer: string) {
    if (answered || waitingForFlag) return;
    setSelected(answer);
    if (answer === question.answer) setScore(score + 1);
  }

  const startRound = useCallback(async (moveFocus: boolean) => {
    if (busy.current) return;
    busy.current = true;
    try {
      let questions: Question[];
      if (game === "flags") {
        if (!cachedCountries.current && !flagsUnavailable.current) {
          setLoading(true);
          try {
            const response = await fetch("/api/playground/flags", { signal: AbortSignal.timeout(5000) });
            if (response.ok) cachedCountries.current = await response.json();
          } catch {
            // Local flags keep the round playable when the country API is unreachable.
          }
        }
        const countries = [...new Map([
          ...(flagsUnavailable.current ? [] : cachedCountries.current ?? []),
          ...starterCountries,
        ].map((country) => [country.code, country])).values()];
        const ambiguous = [["id", "mc"], ["td", "ro"], ["au", "hm"], ["no", "sj"], ["fi", "ax"]];
        const pool = countries.map((country) => ({ id: country.code, country }));
        questions = nextQuestions(pool, seen.current, 5).map(({ country }) => {
          const excluded = ambiguous.find((group) => group.includes(country.code)) ?? [country.code];
          const choices = shuffle(countries.filter(({ code, name }) =>
            !excluded.includes(code) && name !== country.name,
          )).slice(0, 3);
          return flagQuestion(country, shuffle([country, ...choices]));
        });
      } else if (game === "design") {
        questions = nextQuestions(designQuestions, seen.current, 3)
          .map((item) => ({ ...item, options: shuffle(item.options) }));
      } else {
        questions = nextQuestions(projectQuestions, seen.current, 1)
          .map((item) => projectQuestion(item));
      }
      questions.forEach(({ id }) => seen.current.add(id));
      setRound(questions);
      setPosition(0);
      setSelected(undefined);
      setScore(0);
      setLoadedFlag(undefined);
      if (moveFocus) focusHeading();
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [game, focusHeading]);

  useEffect(() => {
    if (active && round.length === 0) void startRound(false);
  }, [active, round.length, startRound]);

  function replaceUnavailableFlag() {
    flagsUnavailable.current = true;
    const usedThisRound = new Set(round.map(({ id }) => id));
    const country = starterCountries.find(({ code }) => !seen.current.has(code) && !usedThisRound.has(code))
      ?? starterCountries.find(({ code }) => !usedThisRound.has(code));
    if (!country || !question) return;

    const replacement = flagQuestion(country, shuffle([
      country, ...shuffle(starterCountries.filter(({ code }) => code !== country.code)).slice(0, 3),
    ]));
    seen.current.add(replacement.id);
    setRound((current) => current.map((item, index) =>
      index === position && item.id === question.id ? replacement : item,
    ));
  }

  if (!round.length) {
    return (
      <div className="grid min-h-52 place-items-center rounded-2xl border border-rule bg-paper-raised p-4">
        <p role="status" className="text-ink-60">{game === "flags" ? "Loading flags…" : "Setting up your round…"}</p>
      </div>
    );
  }

  return (
    <div className={`grid gap-4 rounded-2xl border border-rule bg-paper-raised p-3 sm:p-4 ${visual ? "sm:grid-cols-[2fr_3fr]" : ""}`}>
      {visual && (
        <div className="grid min-h-40 place-items-center rounded-xl bg-leaf-dim px-5 py-6 sm:min-h-64 sm:p-8">
          {question?.country && <FlagArt key={question.id} country={question.country} onLoad={() => setLoadedFlag(question.id)} onError={replaceUnavailableFlag} />}
          {question?.clue && (
            <blockquote className="m-0 max-w-[24ch] text-center font-serif text-3xl leading-tight text-leaf italic sm:text-4xl">
              {question.clue}
            </blockquote>
          )}
          {!question && <span className="font-serif text-6xl text-leaf italic" aria-hidden="true">{score}/{round.length}</span>}
        </div>
      )}
      <div className="min-w-0 px-1 py-2 sm:px-3">
        <div className="mb-2 flex flex-wrap justify-between gap-x-5 text-sm font-semibold text-leaf">
          <span>{question && round.length > 1 ? `Question ${position + 1} of ${round.length}` : gameLabel}</span>
          {question && round.length > 1 && <span>Score {score}</span>}
        </div>
        <h3 ref={heading} tabIndex={-1} className="mb-3 text-xl font-semibold tracking-tight">
          {question ? question.prompt : `You got ${score} out of ${round.length}.`}
        </h3>
        {question && (
          <div className="grid gap-2 sm:grid-cols-2">
            {question.options.map(({ label, example, muted }) => {
              const correct = answered && label === question.answer;
              const wrong = answered && label === selected && !correct;
              return (
                <button
                  key={label}
                  type="button"
                  disabled={waitingForFlag}
                  aria-disabled={answered}
                  tabIndex={answered && label !== selected ? -1 : undefined}
                  onClick={() => choose(label)}
                  className={`min-h-11 rounded-lg border px-3 py-2 text-left text-sm font-semibold break-words ${
                    correct ? "border-leaf bg-leaf-dim text-leaf"
                      : wrong ? "border-red-700 bg-red-50 text-red-900"
                      : "border-rule bg-paper-raised aria-[disabled=false]:hover:border-leaf"
                  }`}
                >
                  {label}
                  {example && (
                    <span aria-hidden={muted || undefined} className={`mt-2 block rounded-md border border-rule bg-white p-2 font-normal ${muted ? "text-[#b8bab7]" : "text-ink"}`}>
                      {example}
                    </span>
                  )}
                  {correct && <span className="ml-1" aria-label="Correct">✓</span>}
                  {wrong && <span className="ml-1" aria-label="Incorrect">✕</span>}
                </button>
              );
            })}
          </div>
        )}
        <p role="status" className="mt-3 text-sm text-ink-75">
          {answered && `${selected === question?.answer ? "Correct!" : "Good try."} ${question?.explanation ?? ""}`}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {answered && question?.project && (
            <a href={question.project.anchor} className="inline-flex min-h-11 items-center text-sm font-semibold text-leaf underline underline-offset-4">
              See {question.project.name} <span className="ml-1" aria-hidden="true">↑</span>
            </a>
          )}
          {(answered || !question) && (
            <button
              type="button"
              className={actionClass}
              disabled={loading}
              onClick={() => {
                if (!question || game === "projects") void startRound(true);
                else {
                  setPosition(position + 1);
                  setSelected(undefined);
                  focusHeading();
                }
              }}
            >
              {loading ? "Loading flags…" : !question ? "Play again" : game === "projects" ? "Another project" : position + 1 === round.length ? "See score" : "Next question"}
            </button>
          )}
        </div>
        {game === "flags" && (
          <a href="https://flagpedia.net" className="mt-3 inline-block text-xs text-ink-60 underline underline-offset-2">
            Flag data from Flagpedia
          </a>
        )}
      </div>
    </div>
  );
}

export function Playground() {
  const [active, setActive] = useState<Game>("flags");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  return (
    <section id="playground" className="pt-16 min-[860px]:pt-[clamp(72px,10vw,128px)]">
      <div className={WRAP}>
        <SectionTitle kicker="Playground">Take a <Accent>play break.</Accent></SectionTitle>
        <div role="tablist" aria-label="Playground games" className="my-4 flex flex-wrap gap-2 sm:my-6">
          {games.map(({ id, label }, index) => (
            <button
              key={id}
              ref={(button) => { tabs.current[index] = button; }}
              type="button"
              role="tab"
              id={`playground-tab-${id}`}
              aria-selected={active === id}
              aria-controls={`playground-game-${id}`}
              tabIndex={active === id ? 0 : -1}
              className="min-h-11 rounded-full border border-rule bg-paper-raised px-3 py-2 text-sm font-semibold text-ink-75 hover:border-leaf aria-selected:border-leaf aria-selected:bg-leaf-dim aria-selected:text-leaf sm:px-4"
              onClick={() => setActive(id)}
              onKeyDown={(event) => {
                const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
                let next: number;
                if (event.key === "Home") next = 0;
                else if (event.key === "End") next = games.length - 1;
                else if (Object.hasOwn(offsets, event.key)) next = (index + offsets[event.key] + games.length) % games.length;
                else return;

                event.preventDefault();
                setActive(games[next].id);
                tabs.current[next]?.focus();
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {games.map(({ id }) => (
          <div key={id} role="tabpanel" id={`playground-game-${id}`} aria-labelledby={`playground-tab-${id}`} hidden={active !== id}>
            <Quiz game={id} active={active === id} />
          </div>
        ))}
      </div>
    </section>
  );
}
