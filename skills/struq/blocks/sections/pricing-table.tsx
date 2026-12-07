"use client";
// pricing-table (Struq section recipe)
// The plans a site sells, side by side: one column per plan, set as plain type on the page's ground and divided by
// hairlines, never as a row of identical cards. Each plan has its name, a short line on who it is for, the price at
// display size with the period beside it, its feature rows and one action. One plan can be the highlighted one: it
// stands on a surface step, its action is the one filled button, and a plain note under its name says why. Nothing
// else changes, so the highlight reads without colour alone.
//
// <PricingTable
//   title="Wat het kost."
//   plans={[
//     { name: "Los", line: "Voor één klus.", price: "€90", period: "per uur",
//       features: [{ label: "Eén afspraak" }, { label: "Spoedservice", included: false }],
//       cta: { label: "Plan een klus", href: "/afspraak" } },
//     { name: "Abonnement", note: "Het meest gekozen", highlighted: true, price: "€40", period: "per maand", ... },
//   ]} />
//
// Every word and number comes from the props: the block carries no default price, plan or feature, so a brief that
// gives no prices gets no pricing table. Two to four plans; three reads best. Put the same features in the same order
// in every plan, so the rows line up across the columns; a feature a plan lacks is `included: false`, drawn muted and
// struck through, and read out as "Not included" (the `labels` prop translates it).
//
// How it moves: when the plans scroll into view they rise from their bottom edge one after another, on the site's
// temperament (./feel): a clip that opens and a short travel, once. Clip and travel are cleared when they finish, so
// nothing stays clipped and a focus ring is never cut. Hover only fills a button. Nothing is pinned or scrubbed.
//
// Structure: a section with its heading, then a list of plans; each plan is an article with a heading, its price, a
// list of feature rows and a link. Phones: the plans stack in one column, a hairline between them, each action full
// width and 44px tall. Reduced motion: the plans are simply there. Without scripts: the same, nothing is hidden.
// Focus: every action shows an ink outline, which holds its contrast on every ground in both light and dark. The
// important form is needed: kit/blocks.css sets the ring to accent without a layer, and that beats a plain utility.
// Rows: from lg the plans share six row tracks (name, note, line, price, features, action) through subgrid, so a note
// on one plan never pushes the rest of that plan out of line with its neighbours.
import { useId, useRef } from "react";
import { feel, LOCKED, prefersReduced } from "../kit/feel";
import { gsap, useGSAP } from "../kit/gsap";
import { staggerIn, timeIn, travelIn } from "../kit/tempo";

type Feature = {
  /** The row, in a few words: what the plan gives. */
  label: string;
  /** False for a feature this plan does not have; the row stays so the columns line up. */
  included?: boolean;
};

type Plan = {
  name: string;
  /** One short line on who the plan is for. */
  line?: string;
  /** A short plain note under the name, for the highlighted plan: why it stands out. Text, never a pill. */
  note?: string;
  /** The price as written, with its currency ("€40"), or a word ("Gratis"). Never a computed number. */
  price: string;
  /** What the price is for: "per maand", "per hour". Beside the price, small. */
  period?: string;
  features: Feature[];
  /** The one action: what happens, as a verb, and where it goes. */
  cta: { label: string; href: string };
  /** One plan at most. It stands on a surface step and takes the filled button. */
  highlighted?: boolean;
};

type Props = {
  /** The section's heading. */
  title: string;
  /** An optional line under the heading. */
  lead?: string;
  /** Two to four plans; three reads best. Only the first four are drawn. */
  plans: Plan[];
  /** Spoken text for a feature a plan lacks; set it in the page's language. */
  labels?: { excluded?: string };
  className?: string;
};

// Seconds as measured in the weighted feel; the site's temperament sets the live numbers.
const T = {
  open: 1.0, // one plan rising from its bottom edge
  stagger: 0.12,
  travel: 40, // px
} as const;

export function PricingTable({ title, lead, plans, labels, className = "" }: Props) {
  const root = useRef<HTMLElement>(null);
  const excluded = labels?.excluded ?? "Not included";
  const titleId = useId();
  const planId = useId();
  // Four columns at most: a fifth plan is not drawn, so the grid never wraps under the first.
  const shown = plans.slice(0, 4);
  const count = Math.max(shown.length, 1);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      // The pre-paint gate in blocks.css lets go; from here the block draws its own entrance (or none).
      el.dataset.motion = "";
      if (prefersReduced()) return;
      const items = Array.from(el.querySelectorAll<HTMLElement>("[data-plan]"));
      if (!items.length) return;
      const f = feel(el);
      const tween = gsap.fromTo(
        items,
        { clipPath: "inset(100% 0% 0% 0%)", y: travelIn(f, T.travel) },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          y: 0,
          duration: timeIn(f, T.open),
          ease: f.ease.enter,
          stagger: staggerIn(f, T.stagger, "block"),
          clearProps: "clipPath,transform",
          scrollTrigger: { trigger: el.querySelector("[data-plans]"), start: LOCKED.trigger.start, once: LOCKED.trigger.once },
        },
      );
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        for (const p of items) {
          p.style.clipPath = "";
          p.style.transform = "";
        }
      };
    },
    { scope: root, dependencies: [shown.length] },
  );

  return (
    <section
      ref={root}
      data-pricing-table=""
      aria-labelledby={titleId}
      className={`relative bg-surface-0 px-6 py-20 lg:px-[4vw] lg:py-[10svh] ${className}`}
    >
      <div className="mb-12 grid gap-6 lg:mb-[6svh] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-end lg:gap-x-[6vw]">
        <h2 id={titleId} className="font-display max-w-[16ch] text-h2 text-ink">
          {title}
        </h2>
        {lead ? <p className="max-w-[34rem] text-lead text-ink-muted">{lead}</p> : null}
      </div>

      <ul
        role="list"
        data-plans=""
        style={{ ["--plans" as string]: count }}
        className="-mx-6 grid border-t border-line lg:mx-0 lg:grid-cols-[repeat(var(--plans),minmax(0,1fr))] lg:grid-rows-[repeat(6,auto)] lg:border-t-0"
      >
        {shown.map((plan, i) => {
          const id = `${planId}-${i}`;
          const on = plan.highlighted === true;
          return (
            <li
              key={plan.name}
              data-plan=""
              data-highlighted={on ? "" : undefined}
              className={`min-w-0 border-b border-line px-6 lg:border-b-0 lg:px-0 lg:row-span-6 lg:grid lg:grid-rows-subgrid lg:border-l lg:first:border-l-0 ${on ? "bg-surface-2" : ""}`}
            >
              <article aria-labelledby={id} className="flex flex-col px-0 py-10 lg:row-span-6 lg:grid lg:grid-rows-subgrid lg:px-[2vw] lg:py-[5svh]">
                <h3 id={id} className="font-display text-h3 text-ink lg:row-start-1">
                  {plan.name}
                </h3>
                {plan.note ? <p className="mt-2 text-small text-ink lg:row-start-2">{plan.note}</p> : null}
                {plan.line ? <p className={`mt-4 max-w-[28ch] text-body lg:row-start-3 ${on ? "text-ink" : "text-ink-muted"}`}>{plan.line}</p> : null}

                <p className="mt-8 flex flex-wrap items-baseline gap-x-3 gap-y-1 lg:row-start-4">
                  <span className="font-display text-[clamp(2.5rem,1.9rem+2.4vw,4.25rem)] leading-none text-ink">{plan.price}</span>
                  {plan.period ? <span className={`text-small ${on ? "text-ink" : "text-ink-muted"}`}>{plan.period}</span> : null}
                </p>

                <ul role="list" className="mb-10 mt-8 border-t border-line lg:row-start-5">
                  {plan.features.map((feature) => {
                    const has = feature.included !== false;
                    return (
                      <li
                        key={feature.label}
                        className={`border-b border-line py-3 text-body ${has || on ? "text-ink" : "text-ink-muted"}${has ? "" : " line-through"}`}
                      >
                        {has ? null : <span className="sr-only">{excluded}: </span>}
                        {feature.label}
                      </li>
                    );
                  })}
                </ul>

                <a
                  href={plan.cta.href}
                  className={`mt-auto lg:mt-0 inline-flex min-h-[44px] w-full items-center justify-center rounded-[0.15rem] border px-6 py-3 text-center text-body outline-offset-[3px] transition-[background-color,color] duration-[var(--dur-hover-color)] ease-[var(--ease-enter)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ink! motion-reduce:transition-none lg:row-start-6 lg:w-auto lg:justify-self-start lg:self-start ${
                    on
                      ? "border-accent bg-accent text-accent-ink hover:border-ink hover:bg-ink hover:text-surface-0"
                      : "border-ink bg-transparent text-ink hover:bg-ink hover:text-surface-0"
                  }`}
                >
                  {plan.cta.label}
                </a>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
