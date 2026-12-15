import React from "react";
import { Button } from "@/components/ui";

interface FooterActionsProps {
  onContactSupport?: () => void;
}

/** The action under the delivery's details. Track on map lives in the summary card. */
export function FooterActions({ onContactSupport }: FooterActionsProps) {
  return (
    <Button
      label="Contact support"
      variant="secondary"
      icon="chatbox-outline"
      onPress={onContactSupport}
    />
  );
}
