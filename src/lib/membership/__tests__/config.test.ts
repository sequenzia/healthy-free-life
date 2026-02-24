import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMembershipConfigFromValues, getMembershipConfig } from "../config";

describe("getMembershipConfig", () => {
  beforeEach(() => {
    vi.stubEnv("MEMBERSHIP_IO_API_KEY", "test-api-key-123");
    vi.stubEnv("MEMBERSHIP_IO_BASE_URL", "");
    vi.stubEnv("MEMBERSHIP_IO_HUB_ID", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns config with API key from environment", () => {
    const config = getMembershipConfig();
    expect(config.apiKey).toBe("test-api-key-123");
  });

  it("uses default base URL when env var is not set", () => {
    vi.stubEnv("MEMBERSHIP_IO_BASE_URL", "");
    const config = getMembershipConfig();
    expect(config.baseUrl).toBe("https://app.searchie.io/api/v2");
  });

  it("uses custom base URL from environment", () => {
    vi.stubEnv("MEMBERSHIP_IO_BASE_URL", "https://membership.io/api/v2");
    const config = getMembershipConfig();
    expect(config.baseUrl).toBe("https://membership.io/api/v2");
  });

  it("strips trailing slashes from base URL", () => {
    vi.stubEnv("MEMBERSHIP_IO_BASE_URL", "https://membership.io/api/v2///");
    const config = getMembershipConfig();
    expect(config.baseUrl).toBe("https://membership.io/api/v2");
  });

  it("throws when MEMBERSHIP_IO_API_KEY is not set", () => {
    vi.stubEnv("MEMBERSHIP_IO_API_KEY", "");
    expect(() => getMembershipConfig()).toThrow(
      "MEMBERSHIP_IO_API_KEY environment variable is not set",
    );
  });

  it("includes hub ID when provided", () => {
    vi.stubEnv("MEMBERSHIP_IO_HUB_ID", "hub-abc");
    const config = getMembershipConfig();
    expect(config.hubId).toBe("hub-abc");
  });

  it("returns undefined hub ID when not set", () => {
    vi.stubEnv("MEMBERSHIP_IO_HUB_ID", "");
    const config = getMembershipConfig();
    expect(config.hubId).toBeFalsy();
  });
});

describe("createMembershipConfigFromValues", () => {
  it("creates config from provided values", () => {
    const config = createMembershipConfigFromValues("my-key", "https://example.com/api");
    expect(config.apiKey).toBe("my-key");
    expect(config.baseUrl).toBe("https://example.com/api");
  });

  it("uses default base URL when not provided", () => {
    const config = createMembershipConfigFromValues("my-key");
    expect(config.baseUrl).toBe("https://app.searchie.io/api/v2");
  });

  it("strips trailing slashes from base URL", () => {
    const config = createMembershipConfigFromValues("my-key", "https://example.com/api/");
    expect(config.baseUrl).toBe("https://example.com/api");
  });

  it("includes hub ID when provided", () => {
    const config = createMembershipConfigFromValues("my-key", undefined, "hub-123");
    expect(config.hubId).toBe("hub-123");
  });
});
