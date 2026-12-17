/** Normalises tags from the payload and #hashtags found in the caption. */
export function collectHashtags(
  caption: string,
  tags: string[] = [],
): string[] {
  const fromCaption = [...caption.matchAll(/#([\p{L}\p{N}_]+)/gu)].map(
    (match) => match[1],
  );

  return [
    ...new Set(
      [...tags, ...fromCaption]
        .map((tag) => tag.replace(/^#/, '').trim().toLocaleLowerCase('tr'))
        .filter((tag) => tag.length > 0 && tag.length <= 100),
    ),
  ].slice(0, 30);
}
