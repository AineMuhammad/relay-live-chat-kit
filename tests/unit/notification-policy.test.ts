import { describe, expect, it } from "vitest";
import { isOnline, ONLINE_WINDOW_MS, pickRecipients } from "@/server/notifications";

const now = new Date("2026-01-01T12:00:00Z");
const ago = (ms: number) => new Date(now.getTime() - ms);
const agent = (id: string, lastSeenAt: Date | null, emailNotifications = true) => ({ id, email: `${id}@x.dev`, name: id, lastSeenAt, emailNotifications });

describe("isOnline", () => {
  it("counts an agent online inside the presence window only", () => {
    expect(isOnline(ago(1000), now)).toBe(true);
    expect(isOnline(ago(ONLINE_WINDOW_MS + 1), now)).toBe(false);
    expect(isOnline(null, now)).toBe(false);
  });
});

describe("pickRecipients", () => {
  const offlineA = agent("a", ago(10 * 60_000));
  const offlineB = agent("b", null);
  const muted = agent("m", null, false);
  const online = agent("o", ago(5_000));

  it("notifies all offline agents with alerts on when nobody is online", () => {
    expect(pickRecipients([offlineA, offlineB, muted], null, now).map((a) => a.id)).toEqual(["a", "b"]);
  });

  it("notifies nobody about unassigned chats while someone is online", () => {
    expect(pickRecipients([offlineA, online], null, now)).toEqual([]);
  });

  it("notifies only an offline assignee", () => {
    expect(pickRecipients([offlineA, offlineB], "a", now).map((a) => a.id)).toEqual(["a"]);
    expect(pickRecipients([online, offlineB], "o", now)).toEqual([]);
    expect(pickRecipients([muted], "m", now)).toEqual([]);
  });
});
