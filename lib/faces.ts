/** A small face emoji for each activity, picked from its title. Faces only. */
export function faceFor(item: { title: string; kind: string; category: 1 | 2 }): string {
  const t = item.title.toLowerCase();
  const rules: [RegExp, string][] = [
    [/evening prayer/, "😌"],
    [/morning prayer|holy spirit|fruit of the spirit|pray|prayer|gratitude/, "😇"],
    [/worship|music|song/, "🥰"],
    [/bible|verse|passage|scripture|study|read|quiz/, "🤓"],
    [/sermon|teaching|podcast|listen|watch|movie|documentary|film/, "🙂"],
    [/kindness|encourag/, "🤗"],
    [/testimony|share|explain/, "😄"],
    [/reflect|write|goal|review|look back|commit/, "🤔"],
    [/launch|celebrat/, "🤩"],
  ];
  if (item.kind === "group") return "😃";
  for (const [re, e] of rules) if (re.test(t)) return e;
  return item.category === 1 ? "🙂" : "😊";
}

/** Placeholder for the "tell us about it" box: which verse, which song, or anything. */
export function notePrompt(title: string): string {
  const t = title.toLowerCase();
  if (/worship|music|song/.test(t)) return "Which song?";
  if (/bible|verse|passage|scripture|read/.test(t)) return "Which verse or passage?";
  if (/pray|prayer/.test(t)) return "What did you pray about?";
  return "Tell us about it";
}
