import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import projects from "@/data/projects.json";
import { useNav } from "@/context";
import { Accent, SectionTitle, WRAP } from "./shared";

const [project] = projects;

/**
 * Loops muted, and only while it's on screen. Anyone who asked for less motion
 * gets the still image underneath until they press play.
 */
function LoopVideo({
  name,
  video,
  crop,
}: {
  name: string;
  video: string;
  crop: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [paused, setPaused] = useState(true);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = true;
    userPaused.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) el.pause();
        else if (!userPaused.current) el.play().catch(() => {});
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function toggle() {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      userPaused.current = false;
      el.play().catch(() => {});
    } else {
      userPaused.current = true;
      el.pause();
    }
  }

  return (
    <>
      <video
        ref={ref}
        src={`/videos/${video}.mp4`}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onPlaying={() => setStarted(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${crop} ${
          started ? "opacity-100" : "opacity-0"
        }`}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={`${paused ? "Play" : "Pause"} the ${name} preview`}
        className="absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-ink/75 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-ink"
      >
        <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
        {paused ? "Play" : "Pause"}
      </button>
    </>
  );
}

/**
 * The recording in a white frame. The link over it goes to the same site as
 * "Visit site", so it's hidden from keyboard and screen readers to avoid a
 * duplicate link.
 */
function Shot() {
  const { name, image, video, url } = project;
  const crop = "object-top";

  return (
    <div className="rounded-[14px] border border-rule bg-paper-raised p-1.5 shadow-[0_1px_2px_rgba(20,21,26,0.04),0_12px_32px_-12px_rgba(20,21,26,0.12)] transition duration-400 hover:-translate-y-1 hover:shadow-[0_1px_2px_rgba(20,21,26,0.04),0_24px_48px_-16px_rgba(20,21,26,0.2)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 min-[860px]:rounded-[18px] min-[860px]:p-2.5">
      <span className="hidden gap-1.5 px-1.5 pt-1 pb-2.5 min-[860px]:flex">
        <i className="block h-[9px] w-[9px] rounded-full bg-rule" />
        <i className="block h-[9px] w-[9px] rounded-full bg-rule" />
        <i className="block h-[9px] w-[9px] rounded-full bg-rule" />
      </span>
      {/* 16:9 matches the recording, so phones show the whole frame. */}
      <span className="relative block aspect-video overflow-hidden rounded-[9px] bg-paper-sunk min-[860px]:aspect-[16/10] min-[860px]:rounded-[10px]">
        <Image
          src={`/images/${image}.png`}
          alt=""
          fill
          sizes="(max-width: 860px) 100vw, 60vw"
          className={`object-cover ${crop}`}
        />
        <Link
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          aria-hidden="true"
          className="absolute inset-0"
        />
        <LoopVideo name={name} video={video} crop={crop} />
      </span>
    </div>
  );
}

const LINK =
  "inline-flex items-center gap-2 border-b border-leaf-line pb-[3px] text-[15px] font-semibold text-leaf transition-colors hover:border-leaf";

/**
 * One site rather than a gallery: the company products are changed by other
 * teams now, so a visitor could end up judging work that isn't Timilehin's.
 * It sits after Experience so it doesn't read as the only work.
 */
export function Project() {
  const { goTo } = useNav();
  const { name, url } = project;

  return (
    <section id="project" className="pt-16 min-[860px]:pt-[clamp(72px,10vw,128px)]">
      <div
        className={`${WRAP} grid gap-7 min-[860px]:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)] min-[860px]:items-center min-[860px]:gap-[clamp(32px,5vw,64px)]`}
      >
        <div>
          <SectionTitle kicker="Project">
            A site I <Accent>look after</Accent>
          </SectionTitle>
          <h3 className="m-0 mt-5 text-xl font-semibold tracking-[-0.015em] text-ink">
            {name}
          </h3>
          <p className="m-0 mt-2.5 max-w-[44ch] text-base leading-[1.6] text-ink-75">
            A church website for sermons, devotionals and finding a centre
            nearby. I manage it day to day. Most of my other work is on company
            products, some of them internal, so it&apos;s described under
            Experience.
          </p>
          <div className="mt-[22px] flex flex-wrap gap-x-6 gap-y-3">
            <Link href={url} target="_blank" rel="noopener noreferrer" className={LINK}>
              Visit site ↗
              <span className="sr-only"> ({name}, opens in a new tab)</span>
            </Link>
            <a
              href="#experience"
              onClick={(event) => {
                event.preventDefault();
                goTo("experience");
              }}
              className={LINK}
            >
              See where I&apos;ve worked <span aria-hidden="true">↑</span>
            </a>
          </div>
        </div>

        <Shot />
      </div>
    </section>
  );
}
