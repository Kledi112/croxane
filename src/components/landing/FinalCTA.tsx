import Link from "next/link";

type FinalCTAProps = {
  href: string;
  label: string;
};

export function FinalCTA({ href, label }: FinalCTAProps) {
  return (
    <section className="ls-final" aria-labelledby="landing-close">
      <div className="ls-inner ls-final-inner">
        <h2 id="landing-close" className="ls-final-title">
          There are people you should know
          <br />
          who you don&apos;t know exist.
        </h2>
        <p className="ls-final-sub">
          Your AI already knows you.
          <br />
          Let it meet theirs.
        </p>
        <Link href={href} className="landing-btn landing-btn-accent">
          {label}
        </Link>
      </div>
    </section>
  );
}
