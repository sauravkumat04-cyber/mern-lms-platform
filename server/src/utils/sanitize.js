import { FilterXSS } from "xss";

const strictTextFilter = new FilterXSS({
  whiteList: {},
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style", "iframe", "object"]
});

const markdownSafeFilter = new FilterXSS({
  whiteList: {
    p: [],
    br: [],
    strong: [],
    em: [],
    code: [],
    pre: [],
    ul: [],
    ol: [],
    li: [],
    blockquote: [],
    h1: [],
    h2: [],
    h3: [],
    a: ["href", "title"]
  },
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style", "iframe", "object"]
});

export function sanitizePlainText(input) {
  if (typeof input !== "string") return input;
  return strictTextFilter.process(input).trim();
}

export function sanitizeMarkdownText(input) {
  if (typeof input !== "string") return input;
  return markdownSafeFilter.process(input).trim();
}
