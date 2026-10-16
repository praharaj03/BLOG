import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";

const richTextSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), "font", "strike", "u"],
  attributes: {
    ...defaultSchema.attributes,
    font: [
      ...(defaultSchema.attributes?.font ?? []),
      ["face", "Arial", "Courier New", "Georgia", "Times New Roman", "Trebuchet MS", "Verdana"],
      ["size", "1", "2", "3", "4", "5", "6", "7"],
    ],
  },
};

export function Markdown({ children }: { children: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, richTextSchema]]}
        components={{
          a: ({ node: _node, href, children: kids, ...rest }) => {
            const external = href?.startsWith("http");
            return (
              <a
                {...rest}
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer nofollow" : undefined}
                className="text-ocean-300 underline decoration-ocean-400/60 underline-offset-4 transition hover:text-ocean-200"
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
