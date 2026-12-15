import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Sparkles, Star, Rocket } from "lucide-react";

export default function GrandOpeningOverlay({ onComplete }) {
  const [phase, setPhase] = useState("intro"); // intro | countdown | launch
  const [count, setCount] = useState(5);

  useEffect(() => {
    const t = setTimeout(() => setPhase("countdown"), 900);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (phase !== "countdown") return;
    if (count <= 0) {
      const done = setTimeout(() => onComplete?.(), 2600);
      return () => clearTimeout(done);
    }
    const t = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, count, onComplete]);

  const displayPhase = phase === "countdown" && count <= 0 ? "launch" : phase;

  const particles = useMemo(
    () =>
      Array.from({ length: 36 }).map((_, i) => ({
        id: i,
        left: `${(i * 37) % 100}%`,
        delay: `${(i % 12) * 0.18}s`,
        duration: `${3.2 + (i % 5) * 0.5}s`,
        size: 4 + (i % 4) * 3,
        hue: ["#fbbf24", "#a78bfa", "#60a5fa", "#34d399", "#f472b6"][i % 5],
      })),
    []
  );

  const overlay = (
    <div className="fixed inset-0 z-[9999] overflow-hidden bg-[#050816] text-white flex items-center justify-center" style={{ width: "100vw", height: "100dvh" }}>
      <style>{`
        @keyframes go-float { 0%,100%{transform:translateY(0) scale(1);opacity:.35} 50%{transform:translateY(-24px) scale(1.25);opacity:.9} }
        @keyframes go-rise { 0%{transform:translateY(30vh) scale(.6);opacity:0} 15%{opacity:1} 100%{transform:translateY(-110vh) scale(1);opacity:0} }
        @keyframes go-pop { 0%{transform:scale(.4);opacity:0;filter:blur(10px)} 50%{transform:scale(1.08);opacity:1;filter:blur(0)} 100%{transform:scale(1);opacity:1;filter:blur(0)} }
        @keyframes go-ring { 0%{transform:scale(.6);opacity:.9} 100%{transform:scale(2.4);opacity:0} }
        @keyframes go-shimmer { 0%{background-position:0% 50%} 100%{background-position:200% 50%} }
        @keyframes go-launch { 0%{transform:scale(.92);opacity:0} 100%{transform:scale(1);opacity:1} }
        @keyframes go-ray { 0%{transform:translateX(-120%) rotate(12deg)} 100%{transform:translateX(220%) rotate(12deg)} }
      `}</style>

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.35),transparent_40%),radial-gradient(ellipse_at_bottom_right,rgba(251,191,36,0.18),transparent_35%),radial-gradient(ellipse_at_bottom_left,rgba(236,72,153,0.16),transparent_35%)]" />
      <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.2) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />

      {/* floating particles */}
      <div className="absolute inset-0 pointer-events-none">
        {particles.map((p) => (
          <span
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: p.left,
              bottom: "-10vh",
              width: p.size,
              height: p.size,
              background: p.hue,
              boxShadow: `0 0 18px ${p.hue}`,
              animation: `go-rise ${p.duration} linear ${p.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* soft orbs */}
      <div className="absolute top-16 left-16 w-40 h-40 rounded-full bg-indigo-500/20 blur-3xl" style={{ animation: "go-float 6s ease-in-out infinite" }} />
      <div className="absolute bottom-20 right-20 w-52 h-52 rounded-full bg-amber-400/15 blur-3xl" style={{ animation: "go-float 7s ease-in-out infinite 1s" }} />

      <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 border border-white/10 text-amber-200 text-xs font-semibold tracking-[0.28em] uppercase mb-8 backdrop-blur">
          <Sparkles className="w-4 h-4" />
          Ruhama United School
          <Sparkles className="w-4 h-4" />
        </div>

        {displayPhase !== "launch" ? (
          <>
            <p className="text-indigo-200/90 text-sm md:text-base tracking-[0.35em] uppercase mb-4">
              A New Chapter Begins
            </p>
            <h1 className="text-4xl md:text-7xl font-black leading-[1.05] tracking-tight">
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage: "linear-gradient(90deg,#fff7cc,#fbbf24,#c4b5fd,#93c5fd,#fff7cc)",
                  backgroundSize: "200% auto",
                  animation: "go-shimmer 4s linear infinite",
                }}
              >
                Grand Opening
              </span>
            </h1>
            <p className="mt-5 text-slate-300 text-base md:text-xl max-w-2xl mx-auto leading-relaxed">
              Witness the official launch of our digital home.
            </p>

            <div className="mt-12 flex items-center justify-center">
              <div className="relative w-44 h-44 md:w-56 md:h-56 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-amber-300/20" />
                <div className="absolute inset-3 rounded-full border border-indigo-300/20" />
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-400/10 to-indigo-500/10 blur-xl" />
                {displayPhase === "countdown" && (
                  <div key={`ring-${count}`} className="absolute inset-6 rounded-full border-2 border-amber-300/50" style={{ animation: "go-ring 1s ease-out forwards" }} />
                )}
                <div className="relative">
                  {displayPhase === "intro" ? (
                    <div className="text-amber-200 text-lg tracking-[0.3em] font-semibold uppercase" style={{ animation: "go-pop .8s ease-out" }}>
                      Get Ready
                    </div>
                  ) : (
                    <div
                      key={count}
                      className="text-7xl md:text-8xl font-black tabular-nums bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text text-transparent"
                      style={{ animation: "go-pop .85s cubic-bezier(.2,.9,.2,1)" }}
                    >
                      {count > 0 ? count : 1}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-10 flex items-center justify-center gap-2 text-slate-400 text-xs tracking-[0.25em] uppercase">
              <span className="w-10 h-px bg-white/20" />
              {displayPhase === "intro" ? "Preparing the celebration" : "Launching in moments"}
              <span className="w-10 h-px bg-white/20" />
            </div>
          </>
        ) : (
          <div style={{ animation: "go-launch .9s ease-out" }}>
            <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-[0_0_60px_rgba(251,191,36,0.45)] mb-8">
              <Rocket className="w-10 h-10 text-[#1a1205]" />
            </div>
            <p className="text-amber-200/90 tracking-[0.35em] uppercase text-sm mb-4">Welcome to</p>
            <h1 className="text-5xl md:text-7xl font-black leading-tight">
              <span className="bg-gradient-to-r from-amber-100 via-white to-indigo-200 bg-clip-text text-transparent">
                Ruhama United School
              </span>
            </h1>
            <p className="mt-6 text-xl md:text-2xl text-slate-200 font-light">
              Our website is now <span className="text-amber-300 font-semibold">live</span>
            </p>
            <div className="mt-10 flex items-center justify-center gap-3">
              {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} className="w-5 h-5 text-amber-300 fill-amber-300" style={{ animation: `go-float ${1.8 + i * 0.2}s ease-in-out infinite ${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* sheen */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 -left-1/3 w-1/2 h-full bg-gradient-to-r from-transparent via-white/[0.04] to-transparent skew-x-12" style={{ animation: "go-ray 8s ease-in-out infinite" }} />
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(overlay, document.body) : overlay;
}
