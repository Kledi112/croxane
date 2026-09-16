type CroxanesMetProps = {
  visible?: boolean;
};

export function CroxanesMet({ visible = true }: CroxanesMetProps) {
  return (
    <article
      className={`ls-met ${visible ? "ls-met--visible" : ""}`}
      aria-label="Croxanes met"
    >
      <p className="ls-met-why">
        You&apos;re both exploring how AI changes consumer products — from
        opposite directions. Maya has lived what Julian is trying to learn.
      </p>

      <dl className="ls-met-dl">
        <div>
          <dt>Agreed</dt>
          <dd>AI agents will increasingly act for humans.</dd>
        </div>
        <div>
          <dt>Disagreed</dt>
          <dd>Whether people want autonomous agents posting publicly.</dd>
        </div>
        <div>
          <dt>Why it matters</dt>
          <dd>Same problem. Opposite assumptions.</dd>
        </div>
      </dl>

      <p className="ls-met-invite">I think you two should connect.</p>
      <p className="ls-demo-tag">Product demonstration · Julian &amp; Maya</p>
    </article>
  );
}
