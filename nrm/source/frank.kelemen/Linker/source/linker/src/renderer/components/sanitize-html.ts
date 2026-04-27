/** Sanitize HTML to only allow safe tags and attributes */
export function sanitizeHtml(html: string): string {
  const allowed: Record<string, string[]> = {
    b: [], strong: [], i: [], em: [], u: [], s: [], strike: [],
    sub: [], sup: [],
    p: [], br: [], hr: [],
    h1: [], h2: [], h3: [], h4: [],
    ul: [], ol: [], li: [],
    blockquote: [],
    a: ['href'],
    code: [], pre: ['style'],
    div: ['style', 'class'], span: ['style'],
    font: ['color', 'size'],
    table: ['style'], thead: [], tbody: [], tr: [],
    th: ['style', 'colspan', 'rowspan'], td: ['style', 'colspan', 'rowspan'],
    img: ['src', 'alt', 'style'],
    input: ['type', 'checked', 'disabled', 'style'],
  };

  const doc = new DOMParser().parseFromString(html, 'text/html');
  sanitizeNode(doc.body, allowed);
  return doc.body.innerHTML;
}

function sanitizeNode(node: Node, allowed: Record<string, string[]>): void {
  let i = 0;
  while (i < node.childNodes.length) {
    const child = node.childNodes[i];
    if (child.nodeType === Node.TEXT_NODE) { i++; continue; }
    if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as Element;
      const tag = el.tagName.toLowerCase();
      if (!(tag in allowed)) {
        // Replace with its children (re-process them from same index)
        while (el.firstChild) {
          node.insertBefore(el.firstChild, el);
        }
        node.removeChild(el);
        continue;
      } else {
        // Remove disallowed attributes
        const allowedAttrs = allowed[tag];
        for (const attr of Array.from(el.attributes)) {
          if (!allowedAttrs.includes(attr.name)) {
            el.removeAttribute(attr.name);
          }
        }
        // Sanitize style to only allow safe CSS properties
        if (el.hasAttribute('style')) {
          const raw = el.getAttribute('style') ?? '';
          const safeProps = ['color', 'background-color', 'background', 'text-align', 'text-decoration', 'font-size', 'font-weight', 'font-style', 'border', 'border-collapse', 'padding', 'margin', 'width', 'max-width', 'border-radius', 'overflow-x', 'font-family', 'cursor', 'margin-right'];
          const filtered = raw.split(';')
            .map((s) => s.trim())
            .filter((s) => {
              const prop = s.split(':')[0]?.trim().toLowerCase() ?? '';
              return safeProps.includes(prop);
            })
            .join('; ');
          if (filtered) {
            el.setAttribute('style', filtered);
          } else {
            el.removeAttribute('style');
          }
        }
        // Sanitize href to prevent javascript: protocol
        if (el.hasAttribute('href')) {
          const href = el.getAttribute('href') ?? '';
          const isWeb = /^https?:\/\//i.test(href);
          const isFile = /^file:\/\/\//i.test(href);
          const isLocal = /^[a-zA-Z]:[/\\]/i.test(href) || href.startsWith('/') || href.startsWith('\\\\');
          const isAnchor = href.startsWith('#');
          if (!isWeb && !isFile && !isLocal && !isAnchor) {
            el.removeAttribute('href');
          }
        }
        // Sanitize img src — only allow file:/// and https://
        if (tag === 'img' && el.hasAttribute('src')) {
          const src = el.getAttribute('src') ?? '';
          const safeImg = /^https?:\/\//i.test(src) || /^file:\/\/\//i.test(src) || /^data:image\//i.test(src);
          if (!safeImg) {
            el.removeAttribute('src');
          }
        }
        // Only allow checkbox inputs
        if (tag === 'input') {
          if (el.getAttribute('type') !== 'checkbox') {
            while (el.firstChild) node.insertBefore(el.firstChild, el);
            node.removeChild(el);
            continue;
          }
        }
        sanitizeNode(el, allowed);
        i++;
      }
    } else {
      node.removeChild(child);
    }
  }
}
