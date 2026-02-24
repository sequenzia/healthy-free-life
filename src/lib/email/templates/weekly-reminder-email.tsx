import { Button, Heading, Section, Text } from "@react-email/components";

import { BaseLayout } from "./base-layout";

interface WeeklyReminderEmailProps {
  userName: string;
  weekNumber: number;
  trackingUrl: string;
}

export function WeeklyReminderEmail({
  userName = "there",
  weekNumber = 1,
  trackingUrl = "https://example.com/trackers/hec",
}: WeeklyReminderEmailProps) {
  return (
    <BaseLayout preview={`Week ${weekNumber} - Time to log your weekly assessment`}>
      <Heading style={heading}>Weekly Check-In Time</Heading>
      <Text style={paragraph}>Hi {userName},</Text>
      <Text style={paragraph}>
        It&apos;s time to complete your Week {weekNumber} assessment! Consistent
        tracking is key to becoming a metabolic detective and understanding how
        your body responds.
      </Text>
      <Text style={paragraph}>
        Take a few minutes to log your HEC scores, vitality markers, and body
        measurements for this week.
      </Text>
      <Section style={buttonContainer}>
        <Button style={button} href={trackingUrl}>
          Complete Weekly Assessment
        </Button>
      </Section>
      <Text style={secondaryText}>
        Remember: every data point helps paint a clearer picture of your
        metabolic health journey.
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

const secondaryText = {
  fontSize: "14px",
  lineHeight: "20px",
  color: "#8898aa",
  margin: "0 0 16px",
  fontStyle: "italic" as const,
};
