/**
 * membership.io API configuration.
 *
 * The API base URL defaults to app.searchie.io/api/v2 (the legacy domain).
 * Override via MEMBERSHIP_IO_BASE_URL env var if the domain changes.
 */

const DEFAULT_BASE_URL = "https://app.searchie.io/api/v2";

export interface MembershipConfig {
  apiKey: string;
  baseUrl: string;
  hubId?: string;
}

export function getMembershipConfig(): MembershipConfig {
  const apiKey = process.env.MEMBERSHIP_IO_API_KEY;

  if (!apiKey) {
    throw new Error(
      "MEMBERSHIP_IO_API_KEY environment variable is not set. " +
        "Add it to your .env.local file. " +
        "Requires a membership.io Scale plan.",
    );
  }

  const baseUrl = (
    process.env.MEMBERSHIP_IO_BASE_URL || DEFAULT_BASE_URL
  ).replace(/\/+$/, "");

  const hubId = process.env.MEMBERSHIP_IO_HUB_ID || undefined;

  return { apiKey, baseUrl, hubId };
}

export function createMembershipConfigFromValues(
  apiKey: string,
  baseUrl: string = DEFAULT_BASE_URL,
  hubId?: string,
): MembershipConfig {
  return {
    apiKey,
    baseUrl: baseUrl.replace(/\/+$/, ""),
    hubId,
  };
}
