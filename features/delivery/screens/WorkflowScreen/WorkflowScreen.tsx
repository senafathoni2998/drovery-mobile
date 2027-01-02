import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BottomBar,
  Button,
  Card,
  EmptyState,
  HeaderIconButton,
  IconBubble,
  Text,
  type IoniconName,
} from "@/components/ui";
import { t } from "@/i18n";
import { colors, palette, textStyles } from "@/styles/common";
import { WORKFLOWS } from "../../workflow/data";
import { reasonOf } from "@/hooks/useLoaded";
import { workflowApi } from "../../services/workflowApi";
import type { WorkflowStep } from "../../workflow/types";
import { ChecklistStep } from "./components/ChecklistStep";
import { ChooseDelivery } from "./components/ChooseDelivery";
import { DroneButtonStep } from "./components/DroneButtonStep";
import { InstructionStep } from "./components/InstructionStep";
import { QRDisplayStep } from "./components/QRDisplayStep";
import { QRScanStep } from "./components/QRScanStep";
import { StatusCheckStep } from "./components/StatusCheckStep";

// Steps that carry their own icon in the data use it; the rest are named by type.
const STEP_ICONS: Record<WorkflowStep["type"], IoniconName> = {
  checklist: "checkmark",
  qr_display: "qr-code-outline",
  qr_scan: "camera-outline",
  instruction: "cube-outline",
  drone_button: "locate-outline",
  status_check: "flash-outline",
};

function iconFor(step: WorkflowStep): IoniconName {
  return "icon" in step ? (step.icon as IoniconName) : STEP_ICONS[step.type];
}

export function WorkflowScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { workflowId, deliveryId } = useLocalSearchParams<{
    workflowId: string;
    deliveryId?: string;
  }>();

  const workflow = WORKFLOWS[workflowId ?? ""];
  const firstStep = workflow?.steps[0];
  const firstStepGated = firstStep?.type === "checklist" || firstStep?.type === "qr_scan";
  const [currentIndex, setCurrentIndex] = useState(0);
  const [nextEnabled, setNextEnabled] = useState(!firstStepGated);
  const choose = useCallback((id: string) => router.setParams({ deliveryId: id }), [router]);

  if (!workflow) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <EmptyState
          icon="warning-outline"
          title={t("Workflow not found.")}
          actionLabel={t("Go back")}
          onAction={() => router.back()}
        />
      </View>
    );
  }

  if (!deliveryId) {
    return <ChooseDelivery workflowId={workflow.id} title={workflow.title} onChoose={choose} />;
  }

  const step = workflow.steps[currentIndex];
  const isLast = currentIndex === workflow.steps.length - 1;
  const progress = (currentIndex + 1) / workflow.steps.length;

  const isStepGated = (index: number) => {
    const s = workflow.steps[index];
    return s.type === "checklist" || s.type === "qr_scan";
  };

  const handleNext = async () => {
    // Record step completion on the backend
    try {
      await workflowApi.completeStep(deliveryId, workflow.id, step.id);
    } catch (failure) {
      // NOT best-effort. This is the record that the handoff steps actually
      // happened; swallowing it let the user walk the whole flow collecting green
      // ticks while nothing was written. Stop on the step that failed.
      Alert.alert(t("Couldn't save this step"), reasonOf(failure));
      return;
    }
    goOn();
  };

  const goOn = () => {
    if (isLast) {
      // Where the code of the receiver goes, once the package is out.
      router.dismissTo({ pathname: "/delivery-detail", params: { id: deliveryId } });
      return;
    }
    const nextIndex = currentIndex + 1;
    setCurrentIndex(nextIndex);
    setNextEnabled(!isStepGated(nextIndex));
  };

  const handleBack = () => {
    if (currentIndex === 0) {
      router.back();
    } else {
      const prevIndex = currentIndex - 1;
      setCurrentIndex(prevIndex);
      setNextEnabled(!isStepGated(prevIndex));
    }
  };

  const isChecklistStep = step.type === "checklist";
  const isQRScanStep = step.type === "qr_scan";
  const isDisabled = (isChecklistStep || isQRScanStep) && !nextEnabled;
  const stepLabel = t("Step {step} of {count}", { step: currentIndex + 1, count: workflow.steps.length });

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: 10 + insets.top }]}>
        <View style={styles.headerTop}>
          <HeaderIconButton
            icon="arrow-back"
            size={24}
            label={currentIndex === 0 ? t("Go back") : t("Previous step")}
            onPress={handleBack}
          />
          <View style={styles.headerTitleGroup}>
            <Text accessibilityRole="header" numberOfLines={1} style={styles.headerTitle}>
              {workflow.title}
            </Text>
            <Text style={styles.headerSubtitle}>{stepLabel}</Text>
          </View>
        </View>

        <View style={styles.progressArea}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={stepLabel}
            style={styles.dotsRow}
          >
            {workflow.steps.map((s, i) => (
              <View
                key={s.id}
                style={[
                  styles.dot,
                  i < currentIndex && styles.dotDone,
                  i === currentIndex && styles.dotCurrent,
                  i > currentIndex && styles.dotUpcoming,
                ]}
              >
                {i < currentIndex && (
                  <Ionicons name="checkmark" size={14} color={palette.white} />
                )}
              </View>
            ))}
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <View style={styles.stepHeader}>
            <IconBubble icon={iconFor(step)} size={48} iconSize={24} tone="mint" />
            <Text numberOfLines={2} style={styles.stepTitle}>
              {step.title}
            </Text>
          </View>

          {step.type === "checklist" && (
            <ChecklistStep
              step={step}
              onReady={(ready) => {
                setNextEnabled(ready);
              }}
            />
          )}
          {step.type === "qr_display" && (
            <QRDisplayStep step={step} deliveryId={deliveryId} />
          )}
          {step.type === "qr_scan" && (
            <QRScanStep
              step={step}
              deliveryId={deliveryId}
              onVerified={() => setNextEnabled(true)}
              onSkip={goOn}
            />
          )}
          {step.type === "instruction" && <InstructionStep step={step} />}
          {step.type === "drone_button" && <DroneButtonStep step={step} />}
          {step.type === "status_check" && <StatusCheckStep step={step} />}
        </Card>
      </ScrollView>

      <BottomBar>
        <Button
          label={step.next_label}
          icon={isLast ? "checkmark-circle-outline" : "arrow-forward"}
          iconAfter={!isLast}
          onPress={handleNext}
          disabled={isDisabled}
          style={styles.next}
        />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.white,
    paddingBottom: 14,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 6,
  },
  headerTitleGroup: {
    flex: 1,
  },
  headerTitle: {
    ...textStyles.title,
  },
  headerSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.muted,
  },
  progressArea: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  progressTrack: {
    height: 6,
    borderRadius: 9999,
    backgroundColor: colors.neutral,
    overflow: "hidden",
  },
  progressFill: {
    height: 6,
    borderRadius: 9999,
    backgroundColor: colors.primary.DEFAULT,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  dotDone: {
    borderColor: palette.green,
    backgroundColor: palette.green,
  },
  dotCurrent: {
    borderColor: palette.green,
  },
  dotUpcoming: {
    borderColor: palette.handle,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  stepHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stepTitle: {
    ...textStyles.h2,
    flex: 1,
    fontSize: 19,
    lineHeight: 26,
  },
  next: {
    flex: 1,
  },
});
