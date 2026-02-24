import { render } from "@react-email/components";
import { describe, expect, it } from "vitest";

import { CoachMessageEmail } from "../templates/coach-message-email";
import { InvitationEmail } from "../templates/invitation-email";
import { MagicLinkEmail } from "../templates/magic-link-email";
import { ModuleUnlockEmail } from "../templates/module-unlock-email";
import { WeeklyReminderEmail } from "../templates/weekly-reminder-email";

describe("InvitationEmail template", () => {
  it("renders with provided props", async () => {
    const html = await render(
      InvitationEmail({
        inviteeName: "Jane",
        inviterName: "Coach Sarah",
        registrationUrl: "https://example.com/register?token=abc123",
      }),
    );
    expect(html).toContain("Jane");
    expect(html).toContain("Coach Sarah");
    expect(html).toContain("https://example.com/register?token=abc123");
    expect(html).toContain("Accept Invitation");
  });

  it("renders with default props", async () => {
    const html = await render(
      InvitationEmail({
        inviteeName: undefined as unknown as string,
        inviterName: undefined as unknown as string,
        registrationUrl: undefined as unknown as string,
      }),
    );
    expect(html).toContain("there");
    expect(html).toContain("your coach");
    expect(html).toContain("Accept Invitation");
  });

  it("includes invitation expiry notice", async () => {
    const html = await render(
      InvitationEmail({
        inviteeName: "Jane",
        inviterName: "Coach Sarah",
        registrationUrl: "https://example.com/register",
      }),
    );
    expect(html).toContain("expire");
  });
});

describe("MagicLinkEmail template", () => {
  it("renders with login URL", async () => {
    const html = await render(
      MagicLinkEmail({
        loginUrl: "https://example.com/auth/verify?token=xyz",
      }),
    );
    expect(html).toContain("https://example.com/auth/verify?token=xyz");
    expect(html).toContain("Sign In");
  });

  it("renders with default props", async () => {
    const html = await render(
      MagicLinkEmail({
        loginUrl: undefined as unknown as string,
      }),
    );
    expect(html).toContain("Sign In");
    expect(html).toContain("10 minutes");
  });

  it("includes security notice", async () => {
    const html = await render(
      MagicLinkEmail({
        loginUrl: "https://example.com/auth/verify",
      }),
    );
    expect(html).toContain("safely ignore");
  });
});

describe("WeeklyReminderEmail template", () => {
  it("renders with provided props", async () => {
    const html = await render(
      WeeklyReminderEmail({
        userName: "Jane",
        weekNumber: 3,
        trackingUrl: "https://example.com/trackers/hec",
      }),
    );
    expect(html).toContain("Jane");
    expect(html).toContain("Week 3");
    expect(html).toContain("https://example.com/trackers/hec");
    expect(html).toContain("Complete Weekly Assessment");
  });

  it("renders with default props", async () => {
    const html = await render(
      WeeklyReminderEmail({
        userName: undefined as unknown as string,
        weekNumber: undefined as unknown as number,
        trackingUrl: undefined as unknown as string,
      }),
    );
    expect(html).toContain("there");
    expect(html).toContain("Complete Weekly Assessment");
  });

  it("includes motivational messaging", async () => {
    const html = await render(
      WeeklyReminderEmail({
        userName: "Jane",
        weekNumber: 1,
        trackingUrl: "https://example.com/trackers",
      }),
    );
    expect(html).toContain("metabolic detective");
  });
});

describe("ModuleUnlockEmail template", () => {
  it("renders with provided props", async () => {
    const html = await render(
      ModuleUnlockEmail({
        userName: "Jane",
        moduleTitle: "Module 3: Understanding HEC",
        moduleUrl: "https://example.com/course/module-3",
      }),
    );
    expect(html).toContain("Jane");
    expect(html).toContain("Module 3: Understanding HEC");
    expect(html).toContain("https://example.com/course/module-3");
    expect(html).toContain("Start Module");
  });

  it("renders with default props", async () => {
    const html = await render(
      ModuleUnlockEmail({
        userName: undefined as unknown as string,
        moduleTitle: undefined as unknown as string,
        moduleUrl: undefined as unknown as string,
      }),
    );
    expect(html).toContain("there");
    expect(html).toContain("Start Module");
  });

  it("includes unlock celebration text", async () => {
    const html = await render(
      ModuleUnlockEmail({
        userName: "Jane",
        moduleTitle: "Module 1",
        moduleUrl: "https://example.com/course",
      }),
    );
    expect(html).toContain("New Module Unlocked");
  });
});

describe("CoachMessageEmail template", () => {
  it("renders with provided props", async () => {
    const html = await render(
      CoachMessageEmail({
        userName: "Jane",
        coachName: "Coach Sarah",
        messagePreview: "Great progress this week! Let me share some thoughts...",
        viewUrl: "https://example.com/notifications",
      }),
    );
    expect(html).toContain("Jane");
    expect(html).toContain("Coach Sarah");
    expect(html).toContain("Great progress this week");
    expect(html).toContain("https://example.com/notifications");
    expect(html).toContain("View Message");
  });

  it("renders with default props", async () => {
    const html = await render(
      CoachMessageEmail({
        userName: undefined as unknown as string,
        coachName: undefined as unknown as string,
        messagePreview: undefined as unknown as string,
        viewUrl: undefined as unknown as string,
      }),
    );
    expect(html).toContain("there");
    expect(html).toContain("View Message");
  });
});
