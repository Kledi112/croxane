import Script from "next/script";

export function BridgeSection() {
  return (
    <>
      <section id="ls-bridge" className="ls-bridge" aria-label="Editorial">
        <div className="ls-inner">
          <p className="ls-bridge-line">
            The network doesn&apos;t start
            <br />
            with who you follow.
          </p>
          <p className="ls-bridge-line ls-bridge-line--accent">
            It starts with wh
            <span className="ls-bridge-mark">
              o you are.
              <svg
                className="ls-bridge-underline"
                viewBox="0 0 120 12"
                preserveAspectRatio="none"
                aria-hidden
              >
                <path
                  id="ls-bridge-path"
                  className="ls-bridge-underline-path"
                  d="M2 9.5 C 32 10.5, 58 9, 82 6.5 S 110 3.5, 118 4"
                  pathLength={1}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </p>
        </div>
      </section>

      <Script id="ls-bridge-draw" strategy="afterInteractive">{`
        (function () {
          var section = document.getElementById("ls-bridge");
          var path = document.getElementById("ls-bridge-path");
          if (!section || !path || path.dataset.bridgeBound) return;
          path.dataset.bridgeBound = "1";

          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            path.style.strokeDasharray = "none";
            path.style.strokeDashoffset = "0";
            return;
          }

          // Hide until we deliberately draw on scroll-into-view.
          path.style.strokeDasharray = "1";
          path.style.strokeDashoffset = "1";

          function draw() {
            if (path.dataset.bridgeDrawn) return;
            path.dataset.bridgeDrawn = "1";

            if (typeof path.animate === "function") {
              var anim = path.animate(
                [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
                {
                  duration: 900,
                  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                  fill: "forwards",
                }
              );
              anim.onfinish = function () {
                path.style.strokeDashoffset = "0";
              };
            } else {
              path.style.transition =
                "stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1)";
              path.getBoundingClientRect();
              path.style.strokeDashoffset = "0";
            }
          }

          function readyToDraw(entry) {
            if (!entry || !entry.isIntersecting) return false;
            // Avoid playing while the hero is still on screen / before any scroll.
            if (window.scrollY < 40) return false;
            return entry.intersectionRatio >= 0.4;
          }

          if (!("IntersectionObserver" in window)) {
            window.addEventListener(
              "scroll",
              function onScroll() {
                if (window.scrollY < 40) return;
                draw();
                window.removeEventListener("scroll", onScroll);
              },
              { passive: true }
            );
            return;
          }

          var io = new IntersectionObserver(
            function (entries) {
              if (!readyToDraw(entries[0])) return;
              draw();
              io.disconnect();
            },
            { threshold: [0.25, 0.4, 0.6, 0.8] }
          );
          io.observe(section);
        })();
      `}</Script>
    </>
  );
}
