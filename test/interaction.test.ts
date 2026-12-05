import { describe, expect, it } from "vitest";
import { isInteractive } from "../src/util/interaction";

describe("isInteractive", () => {
  it("always lets a drawing page be panned and zoomed", () => {
    expect(isInteractive({ embedded: false, enableInteraction: false })).toBe(true);
    expect(isInteractive({ embedded: false, alias: "static", enableInteraction: false })).toBe(
      true,
    );
  });

  it("follows enableInteraction in an embed without a flag", () => {
    expect(isInteractive({ embedded: true, enableInteraction: true })).toBe(true);
    expect(isInteractive({ embedded: true, alias: "", enableInteraction: false })).toBe(false);
    expect(isInteractive({ embedded: true, alias: "My board", enableInteraction: false })).toBe(
      false,
    );
  });

  it("takes the embed's static or interactive flag over the option", () => {
    expect(isInteractive({ embedded: true, alias: "static", enableInteraction: true })).toBe(false);
    expect(isInteractive({ embedded: true, alias: "interactive", enableInteraction: false })).toBe(
      true,
    );
    expect(isInteractive({ embedded: true, alias: "400|Static", enableInteraction: true })).toBe(
      false,
    );
    expect(
      isInteractive({ embedded: true, alias: "wide interactive|400", enableInteraction: false }),
    ).toBe(true);
  });

  it("matches whole words only", () => {
    expect(isInteractive({ embedded: true, alias: "statics", enableInteraction: true })).toBe(true);
  });
});
