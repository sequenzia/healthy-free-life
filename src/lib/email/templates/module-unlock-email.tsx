import { Button, Heading, Section, Text } from "@react-email/components";

import { BaseLayout } from "./base-layout";

interface ModuleUnlockEmailProps {
  userName: string;
  moduleTitle: string;
  moduleUrl: string;
}

export function ModuleUnlockEmail({
  userName = "there",
  moduleTitle = "Module 1: Getting Started",
  moduleUrl = "https://example.com/course",
}: ModuleUnlockEmailProps) {
  return (
    <BaseLayout preview={`New module unlocked: ${moduleTitle}`}>
      <Heading style={heading}>New Module Unlocked!</Heading>
      <Text style={paragraph}>Hi {userName},</Text>
      <Text style={paragraph}>
        Great news! A new module is now available for you:
      </Text>
      <Section style={moduleCard}>
        <Text style={moduleTitle_style}>{moduleTitle}</Text>
      </Section>
      <Text style={paragraph}>
        Dive in when you&apos;re ready and continue building on your progress.
      </Text>
      <Section style={buttonContainer}>
        <Button style={button} href={moduleUrl}>
          Start Module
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

const moduleCard = {
  backgroundColor: "#f0f7f2",
  borderRadius: "8px",
  padding: "16px 20px",
  margin: "8px 0 16px",
  borderLeft: "4px solid #4a7c59",
};

const moduleTitle_style = {
  fontSize: "18px",
  fontWeight: "600" as const,
  color: "#1a1a1a",
  margin: "0",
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
