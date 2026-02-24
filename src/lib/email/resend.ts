import { Resend } from "resend";

let _client: Resend | undefined;

export function getResendClient(): Resend {
  if (!_client) {
    const apiKey = process.env.RESEND_API_KEY ?? process.env.AUTH_RESEND_KEY;
    if (!apiKey) {
      throw new Error(
        "RESEND_API_KEY (or AUTH_RESEND_KEY) environment variable is not set. " +
          "Please add it to your .env.local file. " +
          "Get your API key at https://resend.com/api-keys",
      );
    }
    _client = new Resend(apiKey);
  }
  return _client;
}
