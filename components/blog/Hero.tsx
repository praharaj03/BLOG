export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
        <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-ocean-400/20 bg-ocean-400/5 px-3 py-1 text-xs text-ocean-200">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ocean-400" />
          Notes on engineering, craft and the web
        </p>
        <h1 className="animate-rise mt-6 max-w-3xl text-4xl font-bold leading-[1.1] sm:text-6xl [animation-delay:80ms]">
          Notes from the{" "}
          <span className="bg-gradient-to-r from-ocean-200 via-ocean-400 to-ocean-600 bg-clip-text text-transparent">
            deep end
          </span>{" "}
          of code.
        </h1>
        <p className="animate-rise mt-5 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg [animation-delay:160ms]">
          Practical posts on building software that lasts: architecture decisions, lessons from
          production, and tools worth your time.
        </p>
      </div>

      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-20 opacity-70">
        <svg viewBox="0 0 2880 120" preserveAspectRatio="none" className="h-full w-[200%] animate-wave">
          <path
            fill="rgba(14,116,144,0.28)"
            d="M0,56 c240,64 480,-56 720,-8 c240,48 480,-40 720,8 c240,64 480,-56 720,-8 c240,48 480,-40 720,8 L2880,120 L0,120 Z"
          />
          <path
            fill="rgba(34,211,238,0.12)"
            d="M0,80 c240,-40 480,40 720,12 c240,-24 480,32 720,-12 c240,-40 480,40 720,12 c240,-24 480,32 720,-12 L2880,120 L0,120 Z"
          />
        </svg>
      </div>
    </section>
  );
}
