export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -top-36 -z-10 h-[28rem] w-[28rem] rounded-full bg-ocean-500/[0.08] blur-3xl sm:h-[36rem] sm:w-[36rem]"
      />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-20 sm:px-6 sm:py-28 md:grid-cols-[1fr_auto] md:items-end">
        <div className="relative">
          <span aria-hidden="true" className="absolute -left-6 -top-10 -z-10 h-20 w-20 rounded-full bg-ocean-400/[0.09] blur-2xl sm:-left-10 sm:-top-12 sm:h-28 sm:w-28" />
          <p className="animate-rise text-xs font-semibold uppercase tracking-[0.18em] text-ocean-400">
            A journal of ideas, insights, and stories across every topic
          </p>
          <h1 className="animate-rise mt-5 max-w-3xl text-5xl font-medium leading-[1.08] tracking-tight text-slate-50 sm:text-7xl [animation-delay:80ms]">
            Notes from the{" "}
            <span className="italic text-ocean-300">workbench.</span>
          </h1>
        </div>
        <p className="animate-rise max-w-sm rounded-[2rem] border border-white/[0.06] bg-white/[0.025] px-6 py-5 text-base leading-7 text-slate-400 md:mb-1 [animation-delay:160ms]">
          Ideas, insights, and stories from whatever sparks curiosity—across technology, culture,
          life, and beyond.
        </p>
      </div>
    </section>
  );
}
