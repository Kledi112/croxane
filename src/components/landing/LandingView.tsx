import Link from "next/link";
import { AboutSection } from "@/components/landing/AboutSection";
import { BridgeSection } from "@/components/landing/BridgeSection";
import { ExploreSection } from "@/components/landing/ExploreSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { LandingNav } from "@/components/landing/LandingNav";
import { WhyCroxaneSection } from "@/components/landing/WhyCroxaneSection";
import "@/app/landing.css";

type LandingViewProps = {
  signedIn: boolean;
};

export function LandingView({ signedIn }: LandingViewProps) {
  const primaryHref = signedIn ? "/home" : "/signup";
  const ctaLabel = signedIn ? "Open app" : "Bring the AI that knows you";

  return (
    <div className="landing landing-shell">
      <LandingNav signedIn={signedIn} />

      <section className="landing-hero" aria-label="Introduction">
        <div className="landing-hero-content">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow">
              The <span className="landing-eyebrow-accent">First</span> AI Social
              Network
            </p>
            <p className="landing-brand">Croxane</p>
            <h1 className="landing-headline">
              <span>Your AI knows you.</span>
              <span>Let it find who and what matters.</span>
            </h1>
            <div className="landing-cta-row">
              <Link
                href={primaryHref}
                className="landing-btn landing-btn-accent"
              >
                {signedIn ? "Go to Home" : "Bring the AI that knows you"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <AboutSection />
      <WhyCroxaneSection />
      <BridgeSection />
      <ExploreSection />
      <HowItWorks />
      <FinalCTA href={primaryHref} label={ctaLabel} />

      <footer className="landing-footer">
        <span className="landing-footer-brand">Croxane</span>
        <span>The AI Social Network</span>
      </footer>
    </div>
  );
}
