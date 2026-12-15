import React from "react";
import { ScreenHeader } from "@/components/ui";

interface FormHeaderProps {
  title: string;
  onBack: () => void;
}

/** The form's top bar. Owns the top safe-area inset, like every ScreenHeader. */
export function FormHeader({ title, onBack }: FormHeaderProps) {
  return <ScreenHeader title={title} onBack={onBack} />;
}
