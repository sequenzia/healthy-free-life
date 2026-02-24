import { beforeEach, describe, expect, it, vi } from "vitest";

import { MembershipApiClient, calculateBackoffDelay } from "../client";
import type { MembershipConfig } from "../config";

function createTestConfig(overrides?: Partial<MembershipConfig>): MembershipConfig {
  return {
    apiKey: "test-api-key",
    baseUrl: "https://app.searchie.io/api/v2",
    ...overrides,
  };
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
  });
});

describe("MembershipApiClient", () => {
  let client: MembershipApiClient;

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    client = new MembershipApiClient(createTestConfig());
  });

  describe("request", () => {
    it("sends request with correct headers and authorization", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: () => Promise.resolve({ id: "123" }),
      });
      vi.stubGlobal("fetch", mockFetch);

      await client.request("GET", "/audience");

      expect(mockFetch).toHaveBeenCalledWith(
        "https://app.searchie.io/api/v2/audience",
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({
            Authorization: "Bearer test-api-key",
            "Content-Type": "application/json",
            Accept: "application/json",
          }),
        }),
      );
    });

    it("includes JSON body for POST requests", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        headers: new Headers({ "content-type": "application/json" }),
        json: () => Promise.resolve({ id: "new-123" }),
      });
      vi.stubGlobal("fetch", mockFetch);

      await client.request("POST", "/audience", { email: "test@example.com" });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ email: "test@example.com" }),
        }),
      );
    });

    it("returns success with parsed JSON data on 2xx response", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          headers: new Headers({ "content-type": "application/json" }),
          json: () => Promise.resolve({ id: "member-1", email: "test@example.com" }),
        }),
      );

      const result = await client.request("GET", "/audience/member-1");

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ id: "member-1", email: "test@example.com" });
      expect(result.statusCode).toBe(200);
    });

    it("retries on 500 errors with exponential backoff", async () => {
      const mockFetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          headers: new Headers(),
          text: () => Promise.resolve("Internal Server Error"),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          headers: new Headers(),
          text: () => Promise.resolve("Internal Server Error"),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          headers: new Headers({ "content-type": "application/json" }),
          json: () => Promise.resolve({ id: "recovered" }),
        });

      vi.stubGlobal("fetch", mockFetch);

      const result = await client.request("GET", "/audience");

      expect(mockFetch).toHaveBeenCalledTimes(3);
      expect(result.success).toBe(true);
      expect(result.data).toEqual({ id: "recovered" });
    });

    it("retries on 429 rate limit errors", async () => {
      const mockFetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 429,
          headers: new Headers(),
          text: () => Promise.resolve("Rate limited"),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          headers: new Headers({ "content-type": "application/json" }),
          json: () => Promise.resolve({ ok: true }),
        });

      vi.stubGlobal("fetch", mockFetch);

      const result = await client.request("GET", "/files");

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(result.success).toBe(true);
    });

    it("returns failure after exhausting all retries on server error", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          status: 503,
          headers: new Headers(),
          text: () => Promise.resolve("Service Unavailable"),
        }),
      );

      const result = await client.request("GET", "/audience");

      expect(result.success).toBe(false);
      expect(result.error).toContain("503");
      expect(result.statusCode).toBe(503);
    });

    it("does not retry on 4xx errors (except 429)", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        headers: new Headers(),
        text: () => Promise.resolve("Not Found"),
      });

      vi.stubGlobal("fetch", mockFetch);

      const result = await client.request("GET", "/audience/nonexistent");

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(result.success).toBe(false);
      expect(result.statusCode).toBe(404);
    });

    it("returns special error for 405 Method Not Allowed", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          status: 405,
          headers: new Headers(),
          text: () => Promise.resolve("Method Not Allowed"),
        }),
      );

      const result = await client.request("POST", "/audience");

      expect(result.success).toBe(false);
      expect(result.error).toContain("API base URL may need updating");
      expect(result.statusCode).toBe(405);
    });

    it("retries on network errors (fetch throws)", async () => {
      const mockFetch = vi
        .fn()
        .mockRejectedValueOnce(new Error("Failed to fetch"))
        .mockRejectedValueOnce(new Error("Failed to fetch"))
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          headers: new Headers({ "content-type": "application/json" }),
          json: () => Promise.resolve({ recovered: true }),
        });

      vi.stubGlobal("fetch", mockFetch);

      const result = await client.request("GET", "/files");

      expect(mockFetch).toHaveBeenCalledTimes(3);
      expect(result.success).toBe(true);
    });

    it("returns error after exhausting retries on network failure", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockRejectedValue(new Error("Connection refused")),
      );

      const result = await client.request("GET", "/audience");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Connection refused");
    });

    it("strips leading slashes from path", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: () => Promise.resolve({}),
      });
      vi.stubGlobal("fetch", mockFetch);

      await client.request("GET", "///audience");

      expect(mockFetch).toHaveBeenCalledWith(
        "https://app.searchie.io/api/v2/audience",
        expect.any(Object),
      );
    });
  });

  describe("createMember", () => {
    it("sends POST /audience with email and name", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        headers: new Headers({ "content-type": "application/json" }),
        json: () =>
          Promise.resolve({ id: "m-1", email: "user@test.com", first_name: "John" }),
      });
      vi.stubGlobal("fetch", mockFetch);

      const result = await client.createMember("user@test.com", "John", "Doe");

      expect(result.success).toBe(true);
      expect(result.data?.id).toBe("m-1");
      expect(mockFetch).toHaveBeenCalledWith(
        "https://app.searchie.io/api/v2/audience",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            email: "user@test.com",
            first_name: "John",
            last_name: "Doe",
          }),
        }),
      );
    });

    it("sends only email when name not provided", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        headers: new Headers({ "content-type": "application/json" }),
        json: () => Promise.resolve({ id: "m-2", email: "user@test.com" }),
      });
      vi.stubGlobal("fetch", mockFetch);

      await client.createMember("user@test.com");

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: JSON.stringify({ email: "user@test.com" }),
        }),
      );
    });
  });

  describe("attachHub", () => {
    it("sends POST /audience/{id}/hubs/attach with hub IDs", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: () => Promise.resolve({ success: true }),
      });
      vi.stubGlobal("fetch", mockFetch);

      const result = await client.attachHub("member-1", ["hub-a", "hub-b"]);

      expect(result.success).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        "https://app.searchie.io/api/v2/audience/member-1/hubs/attach",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ hub_ids: ["hub-a", "hub-b"] }),
        }),
      );
    });
  });

  describe("detachHub", () => {
    it("sends POST /audience/{id}/hubs/detach with hub IDs", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: () => Promise.resolve({ success: true }),
      });
      vi.stubGlobal("fetch", mockFetch);

      const result = await client.detachHub("member-1", ["hub-a"]);

      expect(result.success).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        "https://app.searchie.io/api/v2/audience/member-1/hubs/detach",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ hub_ids: ["hub-a"] }),
        }),
      );
    });
  });

  describe("getFiles", () => {
    it("sends GET /files and returns file metadata", async () => {
      const files = [
        { id: "f-1", name: "intro.mp4", type: "video" },
        { id: "f-2", name: "guide.pdf", type: "document" },
      ];
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          headers: new Headers({ "content-type": "application/json" }),
          json: () => Promise.resolve(files),
        }),
      );

      const result = await client.getFiles();

      expect(result.success).toBe(true);
      expect(result.data).toEqual(files);
    });
  });
});
