/**
 * Whether a drawing can be panned and zoomed. A drawing page is the drawing, so it always can.
 * An embedded drawing (`![[drawing.excalidraw]]`, or a popover preview) follows `enableInteraction`,
 * unless the embed's text after `|` has the word `interactive` or `static`
 * (`![[drawing.excalidraw|static]]`), like the words images take as style flags. Obsidian ignores
 * these words; its Excalidraw plugin reads sizes (`|400`) there.
 */
export function isInteractive(opts: {
  embedded: boolean;
  /** the embed's `data-embed-alias`: the text after `|`, e.g. `static` or `interactive|400` */
  alias?: string | null;
  enableInteraction: boolean;
}): boolean {
  if (!opts.embedded) return true;
  const words = (opts.alias ?? "").toLowerCase().split(/[|\s]+/);
  if (words.includes("interactive")) return true;
  if (words.includes("static")) return false;
  return opts.enableInteraction;
}
