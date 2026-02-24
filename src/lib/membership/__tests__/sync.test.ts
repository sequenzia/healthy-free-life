import { describe, expect, it, vi } from "vitest";

import type { MembershipApiClient } from "../client";
import {
  getContentMetadata,
  syncUserOnDeactivation,
  syncUserOnInvitation,
} from "../sync";

function createMockClient(
  overrides?: Partial<MembershipApiClient>,
): MembershipApiClient {
  return {
    createMember: vi.fn().mockResolvedValue({
      success: true,
      data: { id: "member-1", email: "test@example.com" },
      statusCode: 201,
    }),
    attachHub: vi.fn().mockResolvedValue({
      success: true,
      statusCode: 200,
    }),
    detachHub: vi.fn().mockResolvedValue({
      success: true,
      statusCode: 200,
    }),
    getFiles: vi.fn().mockResolvedValue({
      success: true,
      data: [],
      statusCode: 200,
    }),
    request: vi.fn(),
    ...overrides,
  } as unknown as MembershipApiClient;
}

describe("syncUserOnInvitation", () => {
  it("creates member and attaches hub on success", async () => {
    const client = createMockClient();

    const result = await syncUserOnInvitation(
      client,
      "user@example.com",
      ["hub-1"],
      "John",
      "Doe",
    );

    expect(result.success).toBe(true);
    expect(result.memberId).toBe("member-1");
    expect(client.createMember).toHaveBeenCalledWith("user@example.com", "John", "Doe");
    expect(client.attachHub).toHaveBeenCalledWith("member-1", ["hub-1"]);
  });

  it("skips hub attachment when no hub IDs provided", async () => {
    const client = createMockClient();

    const result = await syncUserOnInvitation(client, "user@example.com", []);

    expect(result.success).toBe(true);
    expect(client.createMember).toHaveBeenCalled();
    expect(client.attachHub).not.toHaveBeenCalled();
  });

  it("returns queued=true when member creation fails (API down)", async () => {
    const client = createMockClient({
      createMember: vi.fn().mockResolvedValue({
        success: false,
        error: "HTTP 503: Service Unavailable",
        statusCode: 503,
      }),
    } as unknown as Partial<MembershipApiClient>);

    const result = await syncUserOnInvitation(client, "user@example.com", ["hub-1"]);

    expect(result.success).toBe(false);
    expect(result.queued).toBe(true);
    expect(result.error).toContain("Service Unavailable");
  });

  it("handles duplicate member gracefully (409 Conflict)", async () => {
    const client = createMockClient({
      createMember: vi.fn().mockResolvedValue({
        success: false,
        error: "Member already exists",
        statusCode: 409,
      }),
    } as unknown as Partial<MembershipApiClient>);

    const result = await syncUserOnInvitation(client, "user@example.com", ["hub-1"]);

    expect(result.success).toBe(false);
    expect(result.error).toContain("already exists");
    expect(result.queued).toBeUndefined();
  });

  it("handles duplicate member gracefully (422 Unprocessable)", async () => {
    const client = createMockClient({
      createMember: vi.fn().mockResolvedValue({
        success: false,
        error: "Email already registered",
        statusCode: 422,
      }),
    } as unknown as Partial<MembershipApiClient>);

    const result = await syncUserOnInvitation(client, "user@example.com", ["hub-1"]);

    expect(result.success).toBe(false);
    expect(result.error).toContain("already exists");
    expect(result.queued).toBeUndefined();
  });

  it("returns error when member created but no ID returned", async () => {
    const client = createMockClient({
      createMember: vi.fn().mockResolvedValue({
        success: true,
        data: {},
        statusCode: 201,
      }),
    } as unknown as Partial<MembershipApiClient>);

    const result = await syncUserOnInvitation(client, "user@example.com", ["hub-1"]);

    expect(result.success).toBe(false);
    expect(result.error).toContain("no ID returned");
  });

  it("returns queued=true when hub attachment fails", async () => {
    const client = createMockClient({
      attachHub: vi.fn().mockResolvedValue({
        success: false,
        error: "Hub not found",
        statusCode: 404,
      }),
    } as unknown as Partial<MembershipApiClient>);

    const result = await syncUserOnInvitation(client, "user@example.com", ["hub-1"]);

    expect(result.success).toBe(false);
    expect(result.queued).toBe(true);
    expect(result.memberId).toBe("member-1");
    expect(result.error).toContain("Hub attachment failed");
  });
});

describe("syncUserOnDeactivation", () => {
  it("detaches hubs from member on success", async () => {
    const client = createMockClient();

    const result = await syncUserOnDeactivation(client, "member-1", ["hub-1", "hub-2"]);

    expect(result.success).toBe(true);
    expect(result.memberId).toBe("member-1");
    expect(client.detachHub).toHaveBeenCalledWith("member-1", ["hub-1", "hub-2"]);
  });

  it("returns success when no hub IDs provided", async () => {
    const client = createMockClient();

    const result = await syncUserOnDeactivation(client, "member-1", []);

    expect(result.success).toBe(true);
    expect(client.detachHub).not.toHaveBeenCalled();
  });

  it("returns queued=true when detach fails", async () => {
    const client = createMockClient({
      detachHub: vi.fn().mockResolvedValue({
        success: false,
        error: "HTTP 500: Internal Server Error",
        statusCode: 500,
      }),
    } as unknown as Partial<MembershipApiClient>);

    const result = await syncUserOnDeactivation(client, "member-1", ["hub-1"]);

    expect(result.success).toBe(false);
    expect(result.queued).toBe(true);
    expect(result.error).toContain("Internal Server Error");
  });
});

describe("getContentMetadata", () => {
  it("retrieves file metadata from API", async () => {
    const files = [
      { id: "f-1", name: "video.mp4", type: "video" },
      { id: "f-2", name: "guide.pdf", type: "document" },
    ];
    const client = createMockClient({
      getFiles: vi.fn().mockResolvedValue({
        success: true,
        data: files,
        statusCode: 200,
      }),
    } as unknown as Partial<MembershipApiClient>);

    const result = await getContentMetadata(client);

    expect(result.success).toBe(true);
    expect(result.data).toEqual(files);
  });

  it("returns error when API call fails", async () => {
    const client = createMockClient({
      getFiles: vi.fn().mockResolvedValue({
        success: false,
        error: "Unauthorized",
        statusCode: 401,
      }),
    } as unknown as Partial<MembershipApiClient>);

    const result = await getContentMetadata(client);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});
