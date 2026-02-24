import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY ?? process.env.AUTH_RESEND_KEY;

if (!apiKey) {
  throw new Error(
    "RESEND_API_KEY (or AUTH_RESEND_KEY) environment variable is not set. " +
      "Please add it to your .env.local file. " +
      "Get your API key at https://resend.com/api-keys",
  );
}

export const resend = new Resend(apiKey);
