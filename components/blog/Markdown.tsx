import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// No rehype-raw: raw HTML in posts is rendered as text, so content is XSS-safe.
export function Markdown({ children }: { children: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node: _node, href, children: kids, ...rest }) => {
            const external = href?.startsWith("http");
            return (
              <a
                {...rest}
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer nofollow" : undefined}
                className="text-ocean-300 underline decoration-ocean-400/40 underline-offset-4 transition hover:text-ocean-200"
              >
                {kids}
              </a>
            );
          },
          img: ({ node: _node, ...props }) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img {...props} alt={props.alt ?? ""} loading="lazy" decoding="async" />
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
