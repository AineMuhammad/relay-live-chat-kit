import { describe, expect, it } from "vitest";
import { lastSeq, mergeMessages } from "@/shared/ordering";

type M = { seq: number | null; clientId: string | null; body: string };
const m = (seq: number | null, body: string, clientId: string | null = null): M => ({ seq, clientId, body });

describe("mergeMessages", () => {
  it("sorts by seq regardless of arrival order", () => {
    const merged = mergeMessages([m(3, "c"), m(1, "a")], [m(2, "b")]);
    expect(merged.map((x) => x.body)).toEqual(["a", "b", "c"]);
  });

  it("deduplicates repeated deliveries of the same seq (SSE replay after reconnect)", () => {
    const merged = mergeMessages([m(1, "a"), m(2, "b")], [m(2, "b"), m(3, "c"), m(1, "a")]);
    expect(merged.map((x) => x.seq)).toEqual([1, 2, 3]);
  });

  it("keeps optimistic messages after confirmed ones and drops them once acknowledged", () => {
    const pending = m(null, "sending", "c1");
    const withPending = mergeMessages([m(1, "a")], [pending]);
    expect(withPending.map((x) => x.body)).toEqual(["a", "sending"]);

    const acknowledged = mergeMessages(withPending, [m(2, "sending", "c1")]);
    expect(acknowledged).toEqual([m(1, "a"), m(2, "sending", "c1")]);
  });

  it("keeps a confirmed message even if the stream delivered it before the POST resolved", () => {
    const fromStream = mergeMessages([m(null, "hi", "c1")], [m(4, "hi", "c1")]);
    const fromPost = mergeMessages(fromStream, [m(4, "hi", "c1")]);
    expect(fromPost).toEqual([m(4, "hi", "c1")]);
  });

  it("does not duplicate pending messages with the same clientId", () => {
    expect(mergeMessages([m(null, "x", "c1")], [m(null, "x", "c1")])).toHaveLength(1);
  });
});

describe("lastSeq", () => {
  it("is the highest confirmed seq, ignoring pending messages", () => {
    expect(lastSeq([m(2, ""), m(null, ""), m(5, "")])).toBe(5);
    expect(lastSeq([])).toBe(0);
  });
});
