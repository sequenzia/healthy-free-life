import type { MembershipConfig } from "./config";

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

export interface MembershipApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
}

export interface AudienceMember {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  [key: string]: unknown;
}

export interface FileMetadata {
  id: string;
  name: string;
  type?: string;
  [key: string]: unknown;
}

export interface HubAttachPayload {
  hub_ids: string[];
}

export function calculateBackoffDelay(
  attempt: number,
  baseDelay: number = BASE_DELAY_MS,
): number {
  return baseDelay * Math.pow(2, attempt);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatusCode(statusCode: number): boolean {
  return statusCode === 429 || statusCode >= 500;
}

export class MembershipApiClient {
  private readonly config: MembershipConfig;

  constructor(config: MembershipConfig) {
    this.config = config;
  }

  private buildUrl(path: string): string {
    const cleanPath = path.replace(/^\/+/, "");
    return `${this.config.baseUrl}/${cleanPath}`;
  }

  private buildHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.config.apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
  }

  /**
   * Execute an HTTP request with retry logic (3 attempts, exponential backoff).
   * Logs all API interactions for debugging.
   */
  async request<T = unknown>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<MembershipApiResponse<T>> {
    const url = this.buildUrl(path);
    const headers = this.buildHeaders();

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const requestOptions: RequestInit = {
          method,
          headers,
        };

        if (body && method !== "GET" && method !== "DELETE") {
          requestOptions.body = JSON.stringify(body);
        }

        console.log(
          `[membership.io] ${method} ${url} (attempt ${attempt + 1}/${MAX_RETRIES})`,
        );

        const response = await fetch(url, requestOptions);
        const statusCode = response.status;

        if (statusCode === 405) {
          console.error(
            `[membership.io] 405 Method Not Allowed for ${method} ${url}. ` +
              "The API base URL may have changed. Check MEMBERSHIP_IO_BASE_URL configuration.",
          );
          return {
            success: false,
            error:
              `405 Method Not Allowed: The API base URL may need updating. ` +
              `Current: ${this.config.baseUrl}`,
            statusCode,
          };
        }

        if (!response.ok) {
          const errorBody = await response.text().catch(() => "No response body");

          console.warn(
            `[membership.io] ${method} ${url} returned ${statusCode}: ${errorBody}`,
          );

          if (isRetryableStatusCode(statusCode) && attempt < MAX_RETRIES - 1) {
            const delay = calculateBackoffDelay(attempt);
            console.warn(
              `[membership.io] Retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_RETRIES})...`,
            );
            await sleep(delay);
            continue;
          }

          return {
            success: false,
            error: `HTTP ${statusCode}: ${errorBody}`,
            statusCode,
          };
        }

        let data: T | undefined;
        const contentType = response.headers.get("content-type");
        if (contentType?.includes("application/json")) {
          data = (await response.json()) as T;
        }

        console.log(
          `[membership.io] ${method} ${url} succeeded (${statusCode})`,
        );

        return { success: true, data, statusCode };
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Unknown error";

        console.error(
          `[membership.io] ${method} ${url} threw on attempt ${attempt + 1}/${MAX_RETRIES}: ${errorMessage}`,
        );

        if (attempt < MAX_RETRIES - 1) {
          const delay = calculateBackoffDelay(attempt);
          console.warn(
            `[membership.io] Retrying in ${delay}ms...`,
          );
          await sleep(delay);
          continue;
        }

        return {
          success: false,
          error: errorMessage,
        };
      }
    }

    return { success: false, error: "Unexpected: exhausted all retries" };
  }

  /**
   * POST /audience - Create a new member.
   */
  async createMember(
    email: string,
    firstName?: string,
    lastName?: string,
  ): Promise<MembershipApiResponse<AudienceMember>> {
    const body: Record<string, string> = { email };
    if (firstName) body.first_name = firstName;
    if (lastName) body.last_name = lastName;

    return this.request<AudienceMember>("POST", "/audience", body);
  }

  /**
   * POST /audience/{id}/hubs/attach - Grant hub access to a member.
   */
  async attachHub(
    memberId: string,
    hubIds: string[],
  ): Promise<MembershipApiResponse> {
    const body: HubAttachPayload = { hub_ids: hubIds };
    return this.request("POST", `/audience/${memberId}/hubs/attach`, body);
  }

  /**
   * DELETE /audience/{id}/hubs/detach - Revoke hub access from a member.
   */
  async detachHub(
    memberId: string,
    hubIds: string[],
  ): Promise<MembershipApiResponse> {
    return this.request("POST", `/audience/${memberId}/hubs/detach`, {
      hub_ids: hubIds,
    });
  }

  /**
   * GET /files - Retrieve content metadata for admin CMS.
   */
  async getFiles(): Promise<MembershipApiResponse<FileMetadata[]>> {
    return this.request<FileMetadata[]>("GET", "/files");
  }
}
