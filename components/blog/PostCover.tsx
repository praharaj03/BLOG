import Image from "next/image";

export function PostCover({
  src,
  alt,
  sizes,
  priority = false,
  className = "",
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const remote = /^https?:\/\//i.test(src);
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} loading={priority ? undefined : "lazy"} unoptimized={remote} className={className} />;
}
