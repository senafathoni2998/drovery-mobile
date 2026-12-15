import { StyleSheet } from "react-native";
import { colors } from "@/styles/common";

/**
 * Styles shared by the five account screens (log in, sign up, verify email,
 * forgot and reset password). Each screen is: a white page, an `AuthHero` panel,
 * then a body with 24 dp side padding holding a heading, a sub-line and the form.
 */
export const authStyles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.white,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  heading: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -0.28,
    color: colors.text.primary,
  },
  subline: {
    marginTop: 4,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text.muted,
  },
  fields: {
    gap: 12,
    marginTop: 16,
  },
  // The action under a form: a full-width pill.
  action: {
    marginTop: 18,
  },
  // A text button centred under an action ("Back to login", "Resend ...").
  textAction: {
    alignSelf: "center",
    marginTop: 8,
  },
});
