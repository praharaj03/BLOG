/** Sanitize clipboard and locally recovered HTML before inserting it into the editor. */
export function sanitizeEditorHtml(html: string): string {
  const document = new DOMParser().parseFromString(html, "text/html");
  const allowed = new Set("p div span br b strong i em u s strike del blockquote ul ol li pre code hr h1 h2 h3 h4 h5 h6 table thead tbody tfoot tr td th a img font sup sub details summary".split(" "));
  const discard = new Set("script style svg math iframe object embed link meta base form input button select textarea".split(" "));
  for (const element of Array.from(document.body.querySelectorAll("*"))) {
    const tag = element.tagName.toLowerCase();
    if (discard.has(tag)) { element.remove(); continue; }
    if (!allowed.has(tag)) { element.replaceWith(...element.childNodes); continue; }
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      let keep = name === "title" || (tag === "img" && name === "alt");
      if ((tag === "a" && name === "href") || (tag === "img" && name === "src")) {
        try {
          const url = new URL(attribute.value, window.location.origin);
          keep = ["http:", "https:", ...(name === "href" ? ["mailto:"] : [])].includes(url.protocol);
        } catch { keep = false; }
      }
      if (tag === "font" && name === "face") keep = ["Arial", "Courier New", "Georgia", "Times New Roman", "Trebuchet MS", "Verdana"].includes(attribute.value);
      if (tag === "font" && name === "size") keep = /^[1-7]$/.test(attribute.value);
      if (!keep) element.removeAttribute(attribute.name);
    }
  }
  return document.body.innerHTML;
}
