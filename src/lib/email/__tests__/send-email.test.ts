import { createElement } from "react";
import type { Resend } from "resend";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  calculateBackoffDelay,
  sendEmail,
  sendEmailBatch,
} from "../send-email";

function createMockResend(
  sendFn: (...args: unknown[]) => unknown,
): Resend {
  return {
    emails: {
      send: sendFn,
    },
  } as unknown as Resend;
}

function makeReactElement() {
  return createElement("div", null, "test");
}

describe("calculateBackoffDelay", () => {
  it("returns base delay for attempt 0", () => {
    expect(calculateBackoffDelay(0, 1000)).toBe(1000);
  });

  it("returns 2x delay for attempt 1", () => {
    expect(calculateBackoffDelay(1, 1000)).toBe(2000);
  });

  it("returns 4x delay for attempt 2", () => {
    expect(calculateBackoffDelay(2, 1000)).toBe(4000);
  });

  it("uses default base delay of 1000ms", () => {
    expect(calculateBackoffDelay(0)).toBe(1000);
    expect(calculateBackoffDelay(1)).toBe(2000);
    expect(calculateBackoffDelay(2)).toBe(4000);
  });

  it("works with custom base delay", () => {
    expect(calculateBackoffDelay(0, 500)).toBe(500);
    expect(calculateBackoffDelay(1, 500)).toBe(1000);
    expect(calculateBackoffDelay(2, 500)).toBe(2000);
  });
});

describe("sendEmail", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  it("returns success with message ID on successful send", async () => {
    const mockResend = createMockResend(
      vi.fn().mockResolvedValue({ data: { id: "msg_123" }, error: null }),
    );

    const result = await sendEmail(mockResend, {
      to: "user@example.com",
      subject: "Test",
      react: makeReactElement(),
    });

    expect(result.success).toBe(true);
    expect(result.messageId).toBe("msg_123");
    expect(result.error).toBeUndefined();
  });

  it("retries on transient failure and eventually succeeds", async () => {
    const sendFn = vi
      .fn()
      .mockResolvedValueOnce({
        data: null,
        error: { message: "Server error", name: "server_error" },
      })
      .mockResolvedValueOnce({ data: { id: "msg_456" }, error: null });

    const mockResend = createMockResend(sendFn);

    const result = await sendEmail(mockResend, {
      to: "user@example.com",
      subject: "Test",
      react: makeReactElement(),
    });

    expect(sendFn).toHaveBeenCalledTimes(2);
    expect(result.success).toBe(true);
    expect(result.messageId).toBe("msg_456");
  });

  it("retries 3 times then returns failure", async () => {
    const sendFn = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "Server error", name: "server_error" },
    });

    const mockResend = createMockResend(sendFn);

    const result = await sendEmail(mockResend, {
      to: "user@example.com",
      subject: "Test",
      react: makeReactElement(),
    });

    expect(sendFn).toHaveBeenCalledTimes(3);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Server error");
  });

  it("does not retry on invalid email error", async () => {
    const sendFn = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "Invalid email address", name: "validation_error" },
    });

    const mockResend = createMockResend(sendFn);

    const result = await sendEmail(mockResend, {
      to: "not-an-email",
      subject: "Test",
      react: makeReactElement(),
    });

    expect(sendFn).toHaveBeenCalledTimes(1);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Invalid email address");
  });

  it("handles rate limit errors with backoff", async () => {
    const sendFn = vi
      .fn()
      .mockResolvedValueOnce({
        data: null,
        error: { message: "Rate limited", name: "rate_limit", statusCode: 429 },
      })
      .mockResolvedValueOnce({ data: { id: "msg_789" }, error: null });

    const mockResend = createMockResend(sendFn);

    const result = await sendEmail(mockResend, {
      to: "user@example.com",
      subject: "Test",
      react: makeReactElement(),
    });

    expect(sendFn).toHaveBeenCalledTimes(2);
    expect(result.success).toBe(true);
  });

  it("handles thrown exceptions with retries", async () => {
    const sendFn = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network error"))
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({ data: { id: "msg_recovered" }, error: null });

    const mockResend = createMockResend(sendFn);

    const result = await sendEmail(mockResend, {
      to: "user@example.com",
      subject: "Test",
      react: makeReactElement(),
    });

    expect(sendFn).toHaveBeenCalledTimes(3);
    expect(result.success).toBe(true);
    expect(result.messageId).toBe("msg_recovered");
  });

  it("returns error message from thrown exception after all retries", async () => {
    const sendFn = vi.fn().mockRejectedValue(new Error("Connection refused"));

    const mockResend = createMockResend(sendFn);

    const result = await sendEmail(mockResend, {
      to: "user@example.com",
      subject: "Test",
      react: makeReactElement(),
    });

    expect(sendFn).toHaveBeenCalledTimes(3);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Connection refused");
  });

  it("handles non-Error thrown values", async () => {
    const sendFn = vi.fn().mockRejectedValue("string error");

    const mockResend = createMockResend(sendFn);

    const result = await sendEmail(mockResend, {
      to: "user@example.com",
      subject: "Test",
      react: makeReactElement(),
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Unknown error");
  });

  it("uses custom from address when provided", async () => {
    const sendFn = vi.fn().mockResolvedValue({ data: { id: "msg_custom" }, error: null });
    const mockResend = createMockResend(sendFn);

    await sendEmail(mockResend, {
      to: "user@example.com",
      subject: "Test",
      react: makeReactElement(),
      from: "Custom Sender <custom@example.com>",
    });

    expect(sendFn).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Custom Sender <custom@example.com>",
      }),
    );
  });
});

describe("sendEmailBatch", () => {
  it("sends emails sequentially and returns all results", async () => {
    const callOrder: number[] = [];
    const sendFn = vi.fn().mockImplementation(async () => {
      callOrder.push(callOrder.length + 1);
      return { data: { id: `msg_${callOrder.length}` }, error: null };
    });

    const mockResend = createMockResend(sendFn);

    const results = await sendEmailBatch(mockResend, [
      { to: "a@example.com", subject: "Email 1", react: makeReactElement() },
      { to: "b@example.com", subject: "Email 2", react: makeReactElement() },
      { to: "c@example.com", subject: "Email 3", react: makeReactElement() },
    ]);

    expect(results).toHaveLength(3);
    expect(results.every((r) => r.success)).toBe(true);
    expect(callOrder).toEqual([1, 2, 3]);
  });

  it("continues sending after individual failures", async () => {
    const sendFn = vi
      .fn()
      .mockResolvedValueOnce({ data: { id: "msg_1" }, error: null })
      .mockResolvedValueOnce({
        data: null,
        error: { message: "Invalid email address", name: "validation_error" },
      })
      .mockResolvedValueOnce({ data: { id: "msg_3" }, error: null });

    const mockResend = createMockResend(sendFn);

    const results = await sendEmailBatch(mockResend, [
      { to: "a@example.com", subject: "Email 1", react: makeReactElement() },
      { to: "bad-email", subject: "Email 2", react: makeReactElement() },
      { to: "c@example.com", subject: "Email 3", react: makeReactElement() },
    ]);

    expect(results).toHaveLength(3);
    expect(results[0].success).toBe(true);
    expect(results[1].success).toBe(false);
    expect(results[2].success).toBe(true);
  });

  it("handles empty batch", async () => {
    const mockResend = createMockResend(vi.fn());

    const results = await sendEmailBatch(mockResend, []);

    expect(results).toHaveLength(0);
  });
});
