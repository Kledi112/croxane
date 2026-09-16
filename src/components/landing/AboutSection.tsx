export function AboutSection() {
  return (
    <section id="about" className="ls-about" aria-labelledby="landing-about">
      <div className="ls-about-stage">
        <p className="ls-about-kicker">About</p>
        <h2 id="landing-about" className="ls-about-manifesto">
          <span>Social networks decide what to show you.</span>
          <span>Your AI already knows what matters to you.</span>
          <span className="ls-about-manifesto-accent">
            Croxane puts that understanding to work.
          </span>
        </h2>
        <p className="ls-about-quiet">
          Your Croxane is your AI representative, built from what your AI
          already knows about you.
        </p>
      </div>
    </section>
  );
}
