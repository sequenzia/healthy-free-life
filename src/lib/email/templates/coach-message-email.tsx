import { Button, Heading, Section, Text } from "@react-email/components";

import { BaseLayout } from "./base-layout";

interface CoachMessageEmailProps {
  userName: string;
  coachName: string;
  messagePreview: string;
  viewUrl: string;
}

export function CoachMessageEmail({
  userName = "there",
  coachName = "Your Coach",
  messagePreview = "You have a new message from your coach.",
  viewUrl = "https://example.com/notifications",
}: CoachMessageEmailProps) {
  return (
    <BaseLayout preview={`New message from ${coachName}`}>
      <Heading style={heading}>Message from {coachName}</Heading>
      <Text style={paragraph}>Hi {userName},</Text>
      <Text style={paragraph}>
        {coachName} sent you a message:
      </Text>
      <Section style={messageBox}>
        <Text style={messageText}>{messagePreview}</Text>
      </Section>
      <Section style={buttonContainer}>
        <Button style={button} href={viewUrl}>
          View Message
        </Button>
      </Section>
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

const messageBox = {
  backgroundColor: "#f8f8f8",
  borderRadius: "8px",
  padding: "16px 20px",
  margin: "8px 0 16px",
  borderLeft: "4px solid #6b8fa3",
};

const messageText = {
  fontSize: "15px",
  lineHeight: "22px",
  color: "#484848",
  margin: "0",
  fontStyle: "italic" as const,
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
