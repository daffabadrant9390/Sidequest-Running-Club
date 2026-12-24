import { Reveal } from "@/components/ui/reveal";

/** A few plain words about the club. This is the text search engines read on the home page. */
export function HomeIntro() {
  return (
    <section
      aria-labelledby="home-intro-heading"
      className="mx-auto w-full max-w-[1240px] px-4 sm:px-5 py-16 md:px-10 md:py-24"
    >
      <Reveal>
        <p className="text-[13px] font-semibold tracking-[0.14em] text-accent uppercase">
          / About Sidequest
        </p>
        <h2
          id="home-intro-heading"
          className="mt-3 max-w-4xl font-heading text-heading break-words uppercase"
        >
          A running club in Jakarta. No pace. No pressure. Just run.
        </h2>
      </Reveal>
      <Reveal delayMs={140}>
        <p className="mt-6 max-w-2xl text-base sm:text-lg text-muted-foreground">
          Sidequest is a community of people who run together in Jakarta. Come for the Sunday run,
          stay for the people. Run free. Run together. Everyone is welcome, whether you are a
          first-timer or you have run for years.
        </p>
      </Reveal>
    </section>
  );
}
