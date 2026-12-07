"use client";
// testimonial-wall (Struq section recipe)
// What clients say, as a wall: quotes of any length set as plain type on the page's ground in two or three columns, so
// a short line and a long paragraph sit side by side and the columns settle to about the same height (masonry by CSS
// columns: no script lays anything out). Each quote is a figure: the quote in a blockquote, then the name, the role
// and, when there is one, a small portrait. A hairline lies over each quote and a hairline runs between the columns;
// never a wall of identical cards. One quote can be the featured one: it is set in the display face, larger, and
// nothing else about it changes, so it reads without colour alone.
//
// <TestimonialWall
//   title="Wat klanten zeggen."
//   quotes={[
//     { quote: "Placeholder quote, one or two sentences from a client.", name: "Name Surname", role: "Role, Company" },
//     { quote: "A short one.", name: "Name Surname", role: "Role, Company", featured: true },
//     { quote: "Placeholder quote, a longer one ...", name: "Name Surname", role: "Role, Company", avatar: images.column[0] },
//   ]} />
//
// Every word comes from the props: the block carries no default quote, name or claim, so a brief that gives no real
// quotes gets no testimonial wall. Never write a quote or a name for a client; if there are none yet, leave the block
// out. Put the best quote first: on phones the wall is one column in the order given, and in two or three columns the
// order runs down the first column, then the next.
//
// How it moves: when the quotes scroll into view they rise from their bottom edge, those that arrive together one
// after another, on the site's temperament (./feel): a clip that opens and a short travel, once. Clip and travel are
// cleared when they finish, so nothing stays clipped. Nothing is pinned, scrubbed or hovered.
//
// Structure: a section with its heading, then a list; each quote is a list item holding a figure with a blockquote and
// a figcaption. A portrait is decoration (the name stands beside it), so it carries an empty alt. Long words and
// addresses wrap instead of pushing the column out, so the wall holds to 360px. Phones: one column, a hairline over
// each quote. Reduced motion: the quotes are simply there. Without scripts: the same, nothing is hidden.
// Colour: only ink, ink-muted and the lines on the page ground, the pairs every block already holds; no accent text.
import Image from "next/image";
import { useRef } from "react";
import { feel, LOCKED, prefersReduced } from "../kit/feel";
import { gsap, ScrollTrigger, useGSAP } from "../kit/gsap";
import type { StruqImage } from "../kit/images";
import { staggerIn, travelIn } from "../kit/tempo";

type Quote = {
  /** What the person said, as they said it; one sentence to a short paragraph. No quotation marks: the blockquote is the mark. */
  quote: string;
  /** Who said it. */
  name: string;
  /** Their role and where, in a few words. */
  role?: string;
  /** A small portrait. Optional: without one the caption simply starts at the left edge. */
  avatar?: StruqImage;
  /** One quote at most. It is set larger, in the display face. */
  featured?: boolean;
};

type Props = {
  /** The section's heading. */
  title: string;
  /** An optional line under the heading. */
  lead?: string;
  /** Four to twelve quotes; a mix of short and long reads best. */
  quotes: Quote[];
  className?: string;
};

// Seconds as measured in the weighted feel; the site's temperament sets the live numbers.
const T = {
  open: 0.9, // one quote rising from its bottom edge
  stagger: 0.1,
  travel: 32, // px
} as const;

export function TestimonialWall({ title, lead, quotes, className = "" }: Props) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      // The pre-paint gate in blocks.css lets go; from here the block draws its own entrance (or none).
      el.dataset.motion = "";
      if (prefersReduced()) return;
      const items = Array.from(el.querySelectorAll<HTMLElement>("[data-quote]"));
      if (!items.length) return;
      const f = feel(el);
      gsap.set(items, { clipPath: "inset(100% 0% 0% 0%)", y: travelIn(f, T.travel) });
      // Each quote rises when it reaches the reveal line, so a long wall never makes the last quote wait for the first.
      const triggers = ScrollTrigger.batch(items, {
        start: LOCKED.trigger.start,
        once: LOCKED.trigger.once,
        onEnter: (batch) =>
          gsap.to(batch, {
            clipPath: "inset(0% 0% 0% 0%)",
            y: 0,
            duration: f.duration.enter * (T.open / 0.9),
            ease: f.ease.enter,
            stagger: staggerIn(f, T.stagger, "block"),
            clearProps: "clipPath,transform",
          }),
      });
      return () => {
        for (const t of triggers) t.kill();
        gsap.killTweensOf(items);
        for (const q of items) {
          q.style.clipPath = "";
          q.style.transform = "";
        }
      };
    },
    { scope: root, dependencies: [quotes.length] },
  );

  return (
    <section
      ref={root}
      data-testimonial-wall=""
      aria-labelledby="testimonial-wall-title"
      className={`relative bg-surface-0 px-6 py-20 lg:px-[4vw] lg:py-[10svh] ${className}`}
    >
      <div className="mb-12 grid gap-6 lg:mb-[6svh] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-end lg:gap-x-[6vw]">
        <h2 id="testimonial-wall-title" className="font-display max-w-[16ch] text-h2 text-ink">
          {title}
        </h2>
        {lead ? <p className="max-w-[34rem] text-lead text-ink-muted">{lead}</p> : null}
      </div>

      <ul
        role="list"
        data-quotes=""
        className="columns-1 gap-x-[4vw] md:columns-2 md:[column-rule:1px_solid_var(--line)] lg:columns-3"
      >
        {quotes.map((q, i) => (
          <li
            key={q.name + i}
            data-quote=""
            data-featured={q.featured ? "" : undefined}
            className="min-w-0 break-inside-avoid border-t border-line pb-12 pt-6 md:px-[1vw]"
          >
            <figure className="m-0 min-w-0">
              <blockquote
                className={`m-0 [overflow-wrap:anywhere] [text-wrap:pretty] ${
                  q.featured ? "font-display text-h3 text-ink" : "text-body text-ink"
                }`}
              >
                <p>{q.quote}</p>
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-4">
                {q.avatar ? (
                  <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-[0.2rem] bg-surface-2">
                    <Image
                      src={q.avatar.src}
                      alt=""
                      fill
                      sizes="48px"
                      unoptimized={q.avatar.unoptimized}
                      className="object-cover"
                    />
                  </span>
                ) : null}
                <span className="block min-w-0">
                  <span className="block text-body text-ink [overflow-wrap:anywhere]">{q.name}</span>
                  {q.role ? <span className="block text-small text-ink-muted [overflow-wrap:anywhere]">{q.role}</span> : null}
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
