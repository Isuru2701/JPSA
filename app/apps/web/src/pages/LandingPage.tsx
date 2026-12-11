import { Link, Navigate } from "react-router-dom";
import { useAuthStore } from "../stores";
import { Button } from "../components/Button";
import { ThemeToggle } from "../components/ThemeToggle";

const NAV_LINKS = [
  { href: "#practice", label: "The practice" },
  { href: "#programmes", label: "Three programmes" },
  { href: "#self-host", label: "Self-host" },
];

const CAPABILITY_SIGNALS = [
  "Self-hosted with Docker",
  "Export as Markdown, text, or PDF",
  "AI overview only if you opt in",
];

const FOLIOS = [
  {
    numeral: "I",
    title: "Present Authoring",
    heroPosition: "left-0 top-0 -rotate-6",
    description:
      "Sit the 300-item Big Five assessment for Faults, then Virtues. Narrow each to two to seven traits that define you, and write a structured reflection on each — then generate a consent-gated AI overview if you choose to.",
  },
  {
    numeral: "II",
    title: "Past Authoring",
    heroPosition: "left-14 top-12 rotate-2 sm:left-20",
    description:
      "Divide your life into four to thirteen epochs — seven is the default. Record the experiences that shaped each one, then close with a written conclusion that ties your story together.",
  },
  {
    numeral: "III",
    title: "Future Authoring",
    heroPosition: "left-28 top-24 -rotate-3 sm:left-40",
    description:
      "Warm up with eight short imagination prompts, then write toward an ideal future and away from one you'd avoid. Strategize up to thirteen goals, each worked through seven planning fields.",
  },
];

const ARCHIVE_ITEMS = [
  {
    title: "Export anything, anytime",
    description:
      "Download a single programme or your entire archive as Markdown, plain text, or a polished PDF.",
  },
  {
    title: "One woven narrative",
    description: "Combine Past, Present, and Future into a single printable Life Narrative.",
  },
  {
    title: "Run it yourself",
    description:
      "Deploy the whole stack — web app, API, and Postgres — on infrastructure you control with Docker.",
  },
  {
    title: "AI overview, opt-in only",
    description:
      "Generating a Present overview sends only your Faults and Virtues reflections to OpenAI, and only when you ask for it.",
  },
  {
    title: "Delete on your terms",
    description: "Remove your account and every programme's data permanently, any time, from Settings.",
  },
];

/** Public marketing page introducing the self-hosted Self-Authoring writing practice. */
export function LandingPage() {
  const ready = useAuthStore((s) => s.ready);
  const user = useAuthStore((s) => s.user);

  if (ready && user) return <Navigate to="/app" replace />;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-border bg-surface-elevated/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <p className="font-display text-lg font-semibold text-primary">Self-Authoring</p>
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="hover:text-primary">
                {link.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle className="text-primary" />
            <Link
              to="/login"
              className="hidden text-sm font-medium text-muted hover:text-primary sm:inline-block"
            >
              Sign in
            </Link>
            <Link to="/register">
              <Button size="sm">Begin writing</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl gap-16 px-6 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
          <div className="animate-fade-up">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-dark">
              Present · Past · Future
            </p>
            <h1 className="mt-4 font-display text-4xl font-medium leading-[1.1] text-primary sm:text-5xl">
              A private desk for authoring your own life.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
              Self-Authoring is an independent, self-hosted writing practice — structured prompts, a
              300-item personality assessment, and as much unhurried time as reflection takes.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register">
                <Button>Begin writing</Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary">Sign in</Button>
              </Link>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-muted">
              {CAPABILITY_SIGNALS.map((signal) => (
                <li key={signal} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-accent" aria-hidden="true" />
                  {signal}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative hidden h-80 animate-fade-up-delay-2 lg:block" aria-hidden="true">
            <div className="absolute inset-x-6 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-accent/70 to-transparent" />
            {FOLIOS.map((folio) => (
              <div
                key={folio.title}
                className={`absolute w-56 rounded-2xl border border-border bg-surface-elevated p-5 shadow-lg ${folio.heroPosition}`}
              >
                <p className="font-display text-2xl text-accent-dark">{folio.numeral}</p>
                <p className="mt-1 text-sm font-semibold text-primary">
                  {folio.title.replace(" Authoring", "")}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* The practice */}
        <section id="practice" className="border-t border-border bg-surface-elevated/40">
          <div className="mx-auto max-w-3xl px-6 py-16 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-dark">
              The practice
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-primary">
              Structured reflection, not a diagnosis.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted">
              Each programme gives you specific prompts and enough time to actually think. It isn't
              therapy, treatment, or a productivity score — it's a place to write about what happened,
              who you are, and where you're headed, then keep the result for yourself.
            </p>
            <blockquote className="mt-8 border-l-2 border-accent/60 pl-5 text-left font-display text-lg font-medium italic leading-snug text-primary/90">
              "Enter a reverie — a daydream-like state — and let images and thoughts come to you. Don't
              rush."
            </blockquote>
          </div>
        </section>

        {/* Programmes */}
        <section id="programmes" className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-dark">
              Three programmes
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-primary">
              Authored in three folios.
            </h2>
          </div>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {FOLIOS.map((folio) => (
              <div
                key={folio.title}
                className="rounded-2xl border border-border bg-surface-elevated p-6 shadow-sm"
              >
                <p className="font-display text-3xl text-accent-dark">{folio.numeral}</p>
                <h3 className="mt-3 font-display text-xl font-semibold text-primary">{folio.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{folio.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Archive */}
        <section className="border-t border-border bg-surface-elevated/40">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-dark">
                Your archive
              </p>
              <h2 className="mt-3 font-display text-3xl font-medium text-primary">
                Your writing stays yours.
              </h2>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {ARCHIVE_ITEMS.map((item) => (
                <div key={item.title}>
                  <h3 className="font-semibold text-primary">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
                </div>
              ))}
            </div>
            <p className="mt-10 max-w-2xl text-xs leading-relaxed text-muted/80">
              Self-Authoring stores your reflections on whichever server you choose to run. It is an
              independent project, not a substitute for therapy or medical care.
            </p>
          </div>
        </section>

        {/* Self-host */}
        <section id="self-host" className="mx-auto max-w-4xl px-6 py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-dark">Self-host</p>
          <h2 className="mt-3 font-display text-3xl font-medium text-primary">
            Run it on your own server.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
            The stack is a Docker Compose setup — web app, API, and Postgres — that you deploy wherever
            you like.
          </p>
          <pre className="mt-6 overflow-x-auto rounded-2xl border border-border bg-brand-dark p-5 text-sm text-white/90">
            <code>{`cd app
cp apps/api/.env.example apps/api/.env   # add OPENAI_API_KEY if using AI analysis
docker compose up --build`}</code>
          </pre>
          <p className="mt-4 text-xs text-muted">
            Requires Docker. Read more in the{" "}
            <a
              href="https://github.com/farrukhsydykov/self-authoring"
              className="font-medium text-primary underline underline-offset-2"
            >
              project source
            </a>
            .
          </p>
        </section>

        {/* Closing CTA */}
        <section className="border-t border-border bg-brand-dark">
          <div className="mx-auto max-w-4xl px-6 py-16 text-center">
            <h2 className="font-display text-3xl font-medium text-white">
              Start with Present Authoring.
            </h2>
            <p className="mt-3 text-sm text-white/60">
              Create an account and begin the assessment whenever you're ready.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/register">
                <Button>Begin writing</Button>
              </Link>
              <Link to="/login" className="text-sm font-medium text-white/70 hover:text-white">
                Sign in instead
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="px-6 py-8 text-center text-xs text-muted">
        <p>
          Self-Authoring is an independent, unofficial reimplementation inspired by the Self-Authoring
          programmes. Not affiliated with or endorsed by their original creators.
        </p>
      </footer>
    </div>
  );
}
