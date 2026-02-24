import type { ReactElement } from "react";

import type { Resend } from "resend";

export interface SendEmailOptions {
  to: string;
  subject: string;
  react: ReactElement;
  from?: string;
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

const DEFAULT_FROM =
  process.env.EMAIL_FROM ?? "Metabolic Reboot <noreply@metabolicreboot.com>";

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

function isRateLimitError(error: unknown): boolean {
  if (error && typeof error === "object" && "statusCode" in error) {
    return (error as { statusCode: number }).statusCode === 429;
  }
  return false;
}

function isInvalidEmailError(error: unknown): boolean {
  if (error && typeof error === "object" && "message" in error) {
    const message = String((error as { message: string }).message).toLowerCase();
    return message.includes("invalid") && message.includes("email");
  }
  return false;
}

export function calculateBackoffDelay(attempt: number, baseDelay: number = BASE_DELAY_MS): number {
  return baseDelay * Math.pow(2, attempt);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendEmail(
  resend: Resend,
  options: SendEmailOptions,
): Promise<SendEmailResult> {
  const { to, subject, react, from = DEFAULT_FROM } = options;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const { data, error } = await resend.emails.send({
        from,
        to,
        subject,
        react,
      });

      if (error) {
        if (isInvalidEmailError(error)) {
          console.error(`[email] Invalid email address: ${to}`, error);
          return { success: false, error: `Invalid email address: ${to}` };
        }

        if (isRateLimitError(error)) {
          console.warn(
            `[email] Rate limited on attempt ${attempt + 1}/${MAX_RETRIES}, backing off...`,
          );
          if (attempt < MAX_RETRIES - 1) {
            await sleep(calculateBackoffDelay(attempt));
            continue;
          }
          return { success: false, error: "Rate limit exceeded after all retries" };
        }

        if (attempt < MAX_RETRIES - 1) {
          console.warn(
            `[email] Attempt ${attempt + 1}/${MAX_RETRIES} failed for ${to}: ${error.message}`,
          );
          await sleep(calculateBackoffDelay(attempt));
          continue;
        }

        console.error(`[email] All ${MAX_RETRIES} attempts failed for ${to}`, error);
        return { success: false, error: error.message };
      }

      return { success: true, messageId: data?.id };
    } catch (err) {
      if (attempt < MAX_RETRIES - 1) {
        console.warn(
          `[email] Attempt ${attempt + 1}/${MAX_RETRIES} threw for ${to}:`,
          err,
        );
        await sleep(calculateBackoffDelay(attempt));
        continue;
      }

      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      console.error(`[email] All ${MAX_RETRIES} attempts failed for ${to}:`, err);
      return { success: false, error: errorMessage };
    }
  }

  return { success: false, error: "Unexpected: exhausted all retries" };
}

export async function sendEmailBatch(
  resend: Resend,
  emails: SendEmailOptions[],
): Promise<SendEmailResult[]> {
  const results: SendEmailResult[] = [];
  for (const email of emails) {
    const result = await sendEmail(resend, email);
    results.push(result);
  }
  return results;
}
