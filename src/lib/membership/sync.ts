import type { MembershipApiClient, MembershipApiResponse, FileMetadata } from "./client";

export interface SyncResult {
  success: boolean;
  memberId?: string;
  error?: string;
  queued?: boolean;
}

/**
 * Full sync flow for invitation acceptance:
 * 1. POST /audience (create member)
 * 2. POST /audience/{id}/hubs/attach (grant hub access)
 *
 * If the API is down, returns { success: false, queued: true } to signal
 * the caller should queue this for retry.
 */
export async function syncUserOnInvitation(
  client: MembershipApiClient,
  email: string,
  hubIds: string[],
  firstName?: string,
  lastName?: string,
): Promise<SyncResult> {
  // Step 1: Create member
  const createResult = await client.createMember(email, firstName, lastName);

  if (!createResult.success) {
    // Check if member already exists (409 Conflict or similar)
    if (createResult.statusCode === 409 || createResult.statusCode === 422) {
      console.warn(
        `[membership.io] Member may already exist for ${email}: ${createResult.error}. ` +
          "Proceeding with hub attachment will require the existing member ID.",
      );
      return {
        success: false,
        error: `Member already exists: ${createResult.error}`,
      };
    }

    console.error(
      `[membership.io] Failed to create member for ${email}: ${createResult.error}`,
    );
    return {
      success: false,
      error: createResult.error,
      queued: true,
    };
  }

  const memberId = createResult.data?.id;
  if (!memberId) {
    console.error(
      `[membership.io] Created member for ${email} but no ID returned`,
    );
    return {
      success: false,
      error: "Member created but no ID returned",
    };
  }

  // Step 2: Attach hub access
  if (hubIds.length > 0) {
    const attachResult = await client.attachHub(memberId, hubIds);

    if (!attachResult.success) {
      console.error(
        `[membership.io] Failed to attach hubs for member ${memberId}: ${attachResult.error}`,
      );
      return {
        success: false,
        memberId,
        error: `Hub attachment failed: ${attachResult.error}`,
        queued: true,
      };
    }
  }

  console.log(
    `[membership.io] Successfully synced user ${email} (member ${memberId}) with ${hubIds.length} hub(s)`,
  );

  return { success: true, memberId };
}

/**
 * Sync flow for user deactivation:
 * DELETE /audience/{id}/hubs/detach (revoke access)
 */
export async function syncUserOnDeactivation(
  client: MembershipApiClient,
  memberId: string,
  hubIds: string[],
): Promise<SyncResult> {
  if (hubIds.length === 0) {
    return { success: true, memberId };
  }

  const detachResult = await client.detachHub(memberId, hubIds);

  if (!detachResult.success) {
    console.error(
      `[membership.io] Failed to detach hubs for member ${memberId}: ${detachResult.error}`,
    );
    return {
      success: false,
      memberId,
      error: detachResult.error,
      queued: true,
    };
  }

  console.log(
    `[membership.io] Successfully detached ${hubIds.length} hub(s) from member ${memberId}`,
  );

  return { success: true, memberId };
}

/**
 * Retrieve content metadata for admin CMS.
 */
export async function getContentMetadata(
  client: MembershipApiClient,
): Promise<MembershipApiResponse<FileMetadata[]>> {
  return client.getFiles();
}
