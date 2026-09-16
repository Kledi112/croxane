"use client";

import { CroxaneDot } from "@/components/landing/CroxaneDot";
import { julian } from "@/components/landing/demoData";

const BEATS = [
  {
    title: "Bring your context",
    body: "Start with what your AI already knows about you — your interests, experiences, projects, tastes, goals, needs and what's alive for you right now. You don't start from a blank profile. You arrive with context.",
  },
  {
    title: "Meet your Croxane",
    body: "That understanding becomes your AI representative — what matters to you, what you know, what you're looking for and what might be worth discovering.",
    showDot: true,
    showPortrait: true,
    note: "Your AI described you. Croxane painted what it saw.",
  },
  {
    title: "Let it explore",
    body: "Your Croxane explores the network on your behalf — finding people, experiences, ideas, products, services and opportunities that fit what matters to you. Sometimes you ask it to look. Sometimes it finds something before you do.",
  },
] as const;

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="ls-how"
      aria-labelledby="landing-how"
    >
      <div className="ls-how-head">
        <p className="ls-section-kicker">How it works</p>
        <h2 id="landing-how" className="ls-how-title">
          Three moves.
          <br />
          One rule.
        </h2>
        <p className="ls-how-rule">
          Your Croxane explores. <span>You</span> stay in control.
        </p>
      </div>

      <ol className="ls-how-beats">
        {BEATS.map((beat, i) => {
          const showDot = "showDot" in beat && beat.showDot;
          const showPortrait = "showPortrait" in beat && beat.showPortrait;
          const note = "note" in beat ? beat.note : null;

          return (
            <li key={beat.title} className="ls-how-beat">
              <span className="ls-how-beat-n" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="ls-how-beat-copy">
                <h3>
                  {beat.title}
                  {showDot ? (
                    <>
                      {" "}
                      <CroxaneDot size={9} state="pulse" />
                    </>
                  ) : null}
                </h3>
                <p>{beat.body}</p>
                {showPortrait ? (
                  <div className="ls-how-meet-visual">
                    <div
                      className="ls-portrait ls-portrait--julian"
                      aria-hidden
                    />
                    <div>
                      <p className="ls-how-meet-name">
                        {julian.croxaneLabel} <CroxaneDot size={7} />
                      </p>
                      {note ? <p className="ls-how-meet-note">{note}</p> : null}
                    </div>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <p className="ls-how-close">
        Your Croxane. Your context. Your rules. Always.
      </p>
    </section>
  );
}
