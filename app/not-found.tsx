import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-4 text-center">
      <div>
        <p className="text-sm uppercase tracking-widest text-ocean-300">404</p>
        <h1 className="mt-3 text-4xl font-bold">Lost at sea</h1>
        <p className="mt-3 text-slate-500">This page doesn&apos;t exist, or it was moved.</p>
        <Link href="/" className="btn mt-8">Back to the blog</Link>
      </div>
    </div>
  );
}
