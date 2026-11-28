import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, AudioLines, FileUp, MessageSquareQuote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { StudioMock } from "old version 2/src/components/marketing/StudioMock";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cueline — your slides, on cue" },
      {
        name: "description",
        content:
          "Upload your slide deck and let Cueline follow your voice: it listens live, moves the deck when you finish a slide, and finds the right slide for every question.",
      },
    ],
  }),
  component: LandingPage,
});

const STEPS = [
  {
    icon: FileUp,
    title: "Drop in the PDF",
    body: "Export your deck as a PDF and upload it. Cueline reads every slide and builds a live outline of what each one covers.",
  },
  {
    icon: AudioLines,
    title: "Present out loud",
    body: "Start listening and talk the way you normally do. Cueline keeps up with the room, not a timer, and turns the slide when you've actually finished.",
  },
  {
    icon: MessageSquareQuote,
    title: "Open the floor",
    body: "Switch to Q&A and questions are matched to the slide that answers them — so you're never clicking backwards on stage.",
  },
];

function Wordmark({ dark }) {
  return (
    <span
      className={`font-display text-lg font-semibold tracking-tight ${dark ? "text-white" : "text-[#0f172a]"}`}
    >
      Cueline<span className="text-[#4f46e5]">.</span>
    </span>
  );
}

function LandingPage() {
  const { isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();

  const cta = isAuthenticated ? (
    <Button size="lg" asChild>
      <Link to="/decks">
        Open studio <ArrowRight className="ml-1 h-4 w-4" />
      </Link>
    </Button>
  ) : (
    <Button size="lg" onClick={navigateToLogin} disabled={isLoadingAuth}>
      Open studio <ArrowRight className="ml-1 h-4 w-4" />
    </Button>
  );

  return (
    <main className="min-h-screen bg-[#f8fafc]">
      <section className="relative overflow-hidden bg-[#090d16] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-56 left-1/2 h-[38rem] w-[38rem] -translate-x-1/2 rounded-full bg-[#4f46e5]/25 blur-[130px]"
        />
        <div className="relative mx-auto w-full max-w-6xl px-5 pb-14 pt-6 sm:px-8 sm:pb-20 sm:pt-8">
          <header className="flex items-center justify-between">
            <Wordmark dark />
            <div className="flex items-center gap-2">
              {!isAuthenticated && (
                <Button
                  variant="ghost"
                  className="text-white/70 hover:bg-white/10 hover:text-white"
                  onClick={navigateToLogin}
                >
                  Sign in
                </Button>
              )}
              {isAuthenticated ? (
                <Button asChild variant="secondary" className="hidden sm:inline-flex">
                  <Link to="/decks">My decks</Link>
                </Button>
              ) : (
                <Button variant="secondary" className="hidden sm:inline-flex" onClick={navigateToLogin}>
                  Get started
                </Button>
              )}
            </div>
          </header>

          <div className="mt-14 max-w-3xl sm:mt-20">
            <p className="flex items-center gap-2 font-display text-[11px] uppercase tracking-[0.28em] text-[#10b981]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
              Live slide cueing
            </p>
            <h1 className="mt-5 font-display text-[clamp(2.6rem,8.5vw,5.4rem)] font-semibold leading-[0.94] tracking-[-0.03em]">
              Your slides,
              <br />
              on cue.
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-white/65 sm:text-lg">
              Cueline listens while you present. Finish a slide and the deck moves with you — no clicker
              tapping, no slide running ahead of your voice. Then the Q&amp;A starts, and the right slide
              finds itself.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">{cta}</div>
            <p className="mt-4 text-xs text-white/40">
              Built for the stage — conference rooms, lecture halls, and the questions after.
            </p>
          </div>

          <div className="mt-12 sm:mt-16">
            <StudioMock />
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <h2 className="max-w-2xl font-display text-[clamp(1.75rem,4vw,2.75rem)] font-semibold leading-tight tracking-tight text-[#0f172a]">
          Three steps from file to standing ovation.
        </h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div
              key={step.title}
              className="rounded-lg border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#4f46e5]/10 text-[#4f46e5]">
                  <step.icon className="h-5 w-5" />
                </span>
                <span className="font-display text-sm tabular-nums text-[#cbd5e1]">0{i + 1}</span>
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold text-[#0f172a]">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-[#e2e8f0] bg-white">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="font-display text-[11px] uppercase tracking-[0.28em] text-[#4f46e5]">The Q&amp;A part</p>
            <h2 className="mt-4 font-display text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-tight tracking-tight text-[#0f172a]">
              Someone asks about slide 27. You&apos;re on slide 12.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#475569]">
              In Q&amp;A mode Cueline hears the question, works out which slide actually answers it, and
              brings it up for you. If nothing fits, the slide stays put and you keep the room.
            </p>
          </div>
          <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-5">
            <p className="text-sm text-[#475569]">“How does it handle a room with terrible wifi?”</p>
            <div className="mt-4 flex items-center gap-3 rounded-md border border-[#4f46e5]/30 bg-white p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#4f46e5] font-display text-xs font-semibold text-white">
                27
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-[#0f172a]">
                  Running offline on stage
                </p>
                <p className="text-xs text-[#10b981]">94% match · jumped automatically</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-5 py-10 sm:flex-row sm:items-center sm:px-8">
        <Wordmark />
        <p className="text-xs text-[#64748b]">Your deck, your voice, your timing.</p>
      </footer>
    </main>
  );
}