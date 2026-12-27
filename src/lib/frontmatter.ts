export type ParsedFrontmatter = {
  data: Record<string, string>;
  content: string;
};

const FRONTMATTER_REGEX = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export const parseFrontmatter = (source: string): ParsedFrontmatter => {
  const match = source.match(FRONTMATTER_REGEX);
  if (!match) {
    return { data: {}, content: source };
  }

  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) {
      continue;
    }

    const key = line.slice(0, colonIndex).trim();
    const rawValue = line.slice(colonIndex + 1).trim();
    const value = rawValue.replace(/^(['"])(.*)\1$/, '$2');

    if (key) {
      data[key] = value;
    }
  }

  return {
    data,
    content: source.slice(match[0].length),
  };
};
