export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-36 -z-10 h-[28rem] w-[28rem] rounded-full bg-ocean-500/[0.08] blur-3xl sm:h-[36rem] sm:w-[36rem]" />
      <div className="mx-auto grid max-w-6xl gap-7 px-4 py-16 sm:px-6 sm:py-20 md:grid-cols-[1fr_auto] md:items-end">
        <div className="relative">
          <span aria-hidden="true" className="absolute -left-6 -top-10 -z-10 h-20 w-20 rounded-full bg-ocean-400/[0.09] blur-2xl sm:-left-10 sm:-top-12 sm:h-28 sm:w-28" />
          <p className="animate-rise text-xs font-semibold uppercase tracking-[0.18em] text-ocean-400">A personal blog by Abhisek Praharaj</p>
          <h1 className="animate-rise mt-5 max-w-3xl text-5xl font-medium leading-[1.08] tracking-tight text-slate-50 sm:text-7xl [animation-delay:80ms]">
            Ideas worth <span className="italic text-ocean-300">sharing.</span>
          </h1>
        </div>
        <p className="animate-rise max-w-sm text-base leading-7 text-slate-400 md:mb-1 [animation-delay:160ms]">
          Stories and perspectives on whatever sparks curiosity.
        </p>
      </div>
    </section>
  );
}
