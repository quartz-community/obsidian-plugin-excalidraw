import { describe, expect, it } from "vitest";
import type { PageFrameProps } from "@quartz-community/types";
import { ExcalidrawFrame } from "../src/frames/ExcalidrawFrame";

interface VNode {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
}

function classesIn(node: unknown, out: string[] = []): string[] {
  if (Array.isArray(node)) {
    for (const child of node) classesIn(child, out);
  } else if (node && typeof node === "object" && "props" in node) {
    const vnode = node as VNode;
    if (typeof vnode.props.class === "string") out.push(vnode.props.class);
    classesIn(vnode.props.children, out);
  }
  return out;
}

describe("ExcalidrawFrame", () => {
  // A popover preview shows the page's `.popover-hint` elements; without one, a link to a
  // drawing page showed no preview. The hint is on the frame, not the drawing body, which notes
  // embed (a hint inside another is moved out of it in a preview).
  it("marks the stage around the drawing as the popover preview", () => {
    const tree = ExcalidrawFrame.render({
      componentData: {},
      pageBody: () => null,
      left: [],
    } as unknown as PageFrameProps);
    expect(classesIn(tree)).toContain("excalidraw-stage popover-hint");
  });
});
