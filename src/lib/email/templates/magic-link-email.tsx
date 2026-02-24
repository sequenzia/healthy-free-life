import { Button, Heading, Section, Text } from "@react-email/components";

import { BaseLayout } from "./base-layout";

interface MagicLinkEmailProps {
  loginUrl: string;
}

export function MagicLinkEmail({
  loginUrl = "https://example.com/auth/verify",
}: MagicLinkEmailProps) {
  return (
    <BaseLayout preview="Your sign-in link for Metabolic Reboot">
      <Heading style={heading}>Sign In to Metabolic Reboot</Heading>
      <Text style={paragraph}>
        Click the button below to sign in to your account. This link is valid
        for 10 minutes.
      </Text>
      <Section style={buttonContainer}>
        <Button style={button} href={loginUrl}>
          Sign In
        </Button>
      </Section>
      <Text style={paragraph}>
        If you didn&apos;t request this email, you can safely ignore it. Only
        someone with access to your email can use this link.
      </Text>
    </BaseLayout>
  );
}

const heading = {
  fontSize: "24px",
  fontWeight: "700" as const,
  color: "#1a1a1a",
  margin: "24px 0 16px",
};

const paragraph = {
  fontSize: "16px",
  lineHeight: "24px",
  color: "#484848",
  margin: "0 0 16px",
};

const buttonContainer = {
  textAlign: "center" as const,
  margin: "24px 0",
};

const button = {
  backgroundColor: "#4a7c59",
  borderRadius: "6px",
  color: "#ffffff",
  fontSize: "16px",
  fontWeight: "600" as const,
  textDecoration: "none",
  textAlign: "center" as const,
  padding: "12px 24px",
};
