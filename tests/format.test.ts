import { describe, expect, it } from "vitest";
import {
  normalizeWhitespace,
  sortLinkRefs,
  wrapLines,
} from "../src/format.js";

describe("normalizeWhitespace", () => {
  it("trims trailing spaces on each line", () => {
    const input = "hello   \nworld  \t  \n";
    expect(normalizeWhitespace(input)).toBe("hello\nworld\n");
  });

  it("collapses internal runs of spaces", () => {
    expect(normalizeWhitespace("foo    bar   baz")).toBe("foo bar baz");
  });

  it("normalizes CRLF to LF", () => {
    expect(normalizeWhitespace("a\r\nb\r\nc")).toBe("a\nb\nc");
  });
});

describe("wrapLines", () => {
  it("wraps long lines at the given width", () => {
    const input = "one two three four five six seven eight";
    const expected = "one two three four five six\nseven eight";
    expect(wrapLines(input, 30)).toBe(expected);
  });

  it("preserves blank lines", () => {
    const input = "alpha beta\n\ngamma";
    expect(wrapLines(input, 80)).toBe("alpha beta\n\ngamma");
  });

  it("does not wrap lines already within width", () => {
    expect(wrapLines("short line", 80)).toBe("short line");
  });
});

describe("sortLinkRefs", () => {
  it("sorts reference-style link definitions by label", () => {
    const input = [
      "# Title",
      "",
      "[zebra]: https://z.example",
      "[alpha]: https://a.example",
      "[middle]: https://m.example",
    ].join("\n");
    const expected = [
      "# Title",
      "",
      "[alpha]: https://a.example",
      "[middle]: https://m.example",
      "[zebra]: https://z.example",
    ].join("\n");
    expect(sortLinkRefs(input)).toBe(expected);
  });

  it("leaves documents without link refs unchanged", () => {
    const input = "# Hello\n\nParagraph.";
    expect(sortLinkRefs(input)).toBe(input);
  });
});
