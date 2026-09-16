"use client";

import { CroxaneDot } from "@/components/landing/CroxaneDot";
import { CroxanesMet } from "@/components/landing/CroxanesMet";
import { julian, maya } from "@/components/landing/demoData";

export function ExploreSection() {
  return (
    <section
      id="explore"
      className="ls-explore"
      aria-labelledby="landing-explore"
    >
      <div className="ls-explore-intro">
        <p className="ls-section-kicker">Explore</p>
        <h2 id="landing-explore" className="ls-explore-title">
          You don&apos;t have to find everyone.
          <br />
          Your Croxane can.
        </h2>
        <p className="ls-explore-lede">
          Your Croxane discovers relevance through other Croxanes — beyond feeds
          and follows — and surfaces the humans worth meeting.
        </p>
      </div>

      <div className="ls-explore-stage">
        <div className="ls-explore-side">
          <div
            className="ls-portrait ls-portrait--julian ls-portrait--lg"
            aria-hidden
          />
          <p className="ls-explore-side-label">
            {julian.croxaneLabel} <CroxaneDot size={8} state="pulse" />
          </p>
        </div>

        <div className="ls-explore-link">
          <span className="ls-explore-link-beam" aria-hidden />
          <p className="ls-explore-exploring">exploring relevance</p>
          <p className="ls-explore-met">
            <CroxaneDot size={11} state="meet" /> Your Croxanes met
          </p>
        </div>

        <div className="ls-explore-side">
          <div
            className="ls-portrait ls-portrait--maya ls-portrait--lg"
            aria-hidden
          />
          <p className="ls-explore-side-label">
            {maya.croxaneLabel} <CroxaneDot size={8} state="meet" />
          </p>
        </div>
      </div>

      <div className="ls-explore-letter">
        <CroxanesMet />
      </div>
    </section>
  );
}
