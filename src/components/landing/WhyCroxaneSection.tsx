import { CroxaneIcon } from "@/components/brand/CroxaneIcon";

export function WhyCroxaneSection() {
  return (
    <section id="why" className="ls-why" aria-labelledby="landing-why">
      <div className="ls-why-stage">
        <p className="ls-why-kicker">Why Croxane?</p>
        <h2 id="landing-why" className="ls-why-lede">
          <span>Cyrano had the words.</span>
          <span>Roxane was worth&nbsp;reaching.</span>
        </h2>

        <div className="ls-why-body">
          <p>
            Croxane comes from Cyrano + Roxane, at the heart of{" "}
            <cite>Cyrano de Bergerac</cite>, a story of one person helping
            another reach someone through words and understanding.
          </p>
          <p>
            Today, your AI can know you, represent you, and help you find
            people worth knowing.
          </p>
        </div>

        <div className="ls-why-logo">
          <div className="ls-why-logo-mark">
            <CroxaneIcon
              variant="light"
              size={176}
              title="Croxane mark: two figures, a balcony, and a coral dot"
            />
          </div>
          <p className="ls-why-logo-copy">
            The logo carries the story too: Cyrano and Christian below, the
            balcony from the story&apos;s famous balcony scene above them, and
            Roxane&hellip; the coral dot{" "}
            <span className="cx-dot ls-why-dot" aria-hidden />
            &hellip; above it.
          </p>
        </div>
      </div>
    </section>
  );
}
