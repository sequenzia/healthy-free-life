export { getResendClient } from "./resend";
export { sendEmail, sendEmailBatch, calculateBackoffDelay } from "./send-email";
export type { SendEmailOptions, SendEmailResult } from "./send-email";
export {
  InvitationEmail,
  MagicLinkEmail,
  WeeklyReminderEmail,
  ModuleUnlockEmail,
  CoachMessageEmail,
} from "./templates";
