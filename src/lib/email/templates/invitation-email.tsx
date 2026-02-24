import { Button, Heading, Section, Text } from "@react-email/components";

import { BaseLayout } from "./base-layout";

interface InvitationEmailProps {
  inviteeName: string;
  inviterName: string;
  registrationUrl: string;
}

export function InvitationEmail({
  inviteeName = "there",
  inviterName = "your coach",
  registrationUrl = "https://example.com/register",
}: InvitationEmailProps) {
  return (
    <BaseLayout preview={`${inviterName} invited you to join Metabolic Reboot`}>
      <Heading style={heading}>You&apos;re Invited!</Heading>
      <Text style={paragraph}>Hi {inviteeName},</Text>
      <Text style={paragraph}>
        {inviterName} has invited you to join the Metabolic Reboot program.
        Click the button below to create your account and get started on your
        wellness journey.
      </Text>
      <Section style={buttonContainer}>
        <Button style={button} href={registrationUrl}>
          Accept Invitation
        </Button>
      </Section>
      <Text style={paragraph}>
        This invitation link will expire in 7 days. If you did not expect this
        invitation, you can safely ignore this email.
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
