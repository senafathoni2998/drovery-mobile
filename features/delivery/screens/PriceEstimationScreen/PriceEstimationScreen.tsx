import { t } from "@/i18n";
import { colors, textStyles } from "@/styles/common";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Animated,
  BottomBar,
  Button,
  Card,
  KeyboardSpace,
  Notice,
  Text,
  useFieldInView,
} from "@/components/ui";
import { FadeInDown } from "react-native-reanimated";
import {
  FormHeader,
  FormSection,
  InputField,
  LocationPickerField,
  PackageSizeSelector,
  PackageTypeSelector,
  SwapButton,
} from "../CreateDeliveryScreen/components";
import { styles as formStyles } from "../CreateDeliveryScreen/CreateDeliveryScreen.styles";
import { PACKAGE_SIZES, PACKAGE_TYPES } from "../../packageTypes";
import { draftParams, readDraft } from "../../utils/draft";
import { useAddressShortcuts } from "@/features/addresses/hooks/useAddressShortcuts";
import { MAX_WEIGHT_KG, validateWeight } from "../CreateDeliveryScreen/validators";
import { routeProblem } from "../../utils/routeProblem";
import { parseWeight } from "../../utils/weight";
import { pricingApi } from "../../services/pricingApi";
import type { PriceEstimate } from "@/services/api/types";
import type { PriceEstimationFormData } from "./pricing";

/** How long to wait after the last change before asking for the price. */
const TYPING_PAUSE_MS = 400;

// ── Component ─────────────────────────────────────────────────────────────────

export function PriceEstimationScreen() {
  const scroll = useRef<ScrollView>(null);
  const field = useFieldInView(scroll);
  const router = useRouter();

  const { control, getValues, setValue } = useForm<PriceEstimationFormData>({
    defaultValues: {
      from: "",
      to: "",
      packageSize: "",
      packageWeight: "",
      packageTypes: [],
    },
  });

  const shortcuts = useAddressShortcuts();

  const watched = useWatch({ control });
  const size = watched.packageSize ?? "";
  const weight = parseWeight(watched.packageWeight ?? "") ?? 0;
  const types = (watched.packageTypes ?? []).join();
  const from = watched.from ?? "";
  const to = watched.to ?? "";

  /** What is still needed for a price, in the order of the screen. */
  const missing = !size
    ? t("Select a package size")
    : validateWeight(watched.packageWeight ?? "", size) !== true
      ? t("Enter the package weight")
      : !types
        ? t("Select a package type")
        : null;

  // The server is the ONLY source. There used to be a local calculation here, without the distance:
  // on every keystroke, and for ever after a failed request, it showed a total without the largest
  // part of the price.
  const [quote, setQuote] = useState<PriceEstimate | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setQuote(null);
    setFailed(false);
    if (missing) return;
    // An answer for what was typed a moment ago must not replace the current one.
    let left = false;
    const timer = setTimeout(() => {
      pricingApi
        .estimate({
          packageSize: size,
          packageWeight: weight,
          packageTypes: types.split(","),
          fromAddress: from || undefined,
          toAddress: to || undefined,
        })
        .then((answer) => {
          if (!left) setQuote(answer);
        })
        .catch(() => {
          if (!left) setFailed(true);
        });
    }, TYPING_PAUSE_MS);
    return () => {
      left = true;
      clearTimeout(timer);
    };
  }, [missing, size, weight, types, from, to, attempt]);

  // The server also puts a total on a route that it will not fly.
  const problem = quote ? routeProblem(quote) : null;
  const refused = !!problem && !problem.temporary;
  const breakdown = refused ? null : quote;
  const hasDistance = !!breakdown?.distanceKm;

  const handleCreateDelivery = () =>
    router.push({
      pathname: "/create-delivery",
      params: draftParams(readDraft({ ...getValues(), packageTypes: JSON.stringify(getValues("packageTypes")) })),
    });

  const handleSwap = () => {
    const { from, to } = getValues();
    setValue("from", to);
    setValue("to", from);
  };

  return (
    <KeyboardSpace style={formStyles.screen}>
      <FormHeader title={t("Price estimate")} onBack={() => router.back()} />

      <ScrollView
        ref={scroll}
        {...field}
        contentContainerStyle={[formStyles.formCard, formStyles.scrollContent]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          entering={FadeInDown.delay(100).duration(500)}
          style={s.cards}
        >
          {/* Route */}
          <FormSection title={t("Route")} action={<SwapButton onPress={handleSwap} />}>
            <View>
              <Controller
                control={control}
                name="from"
                render={({ field: { onChange, value } }) => (
                  <LocationPickerField
                    kind="pickup"
                    label={t("Pickup")}
                    modalTitle={t("Pickup location")}
                    placeholder={t("Select pickup location")}
                    value={value}
                    onChange={onChange}
                    shortcuts={shortcuts.filter(({ address }) => address !== to)}
                  />
                )}
              />
              <Controller
                control={control}
                name="to"
                render={({ field: { onChange, value } }) => (
                  <LocationPickerField
                    kind="dropoff"
                    label={t("Drop-off")}
                    modalTitle={t("Drop-off location")}
                    placeholder={t("Select destination")}
                    value={value}
                    onChange={onChange}
                    shortcuts={shortcuts.filter(({ address }) => address !== from)}
                  />
                )}
              />
            </View>
            {problem ? (
              <Notice
                tone={problem.temporary ? "warning" : "error"}
                icon={problem.temporary ? "cloud-outline" : "alert-circle-outline"}
              >
                {problem.reason}
              </Notice>
            ) : null}
          </FormSection>

          {/* Package */}
          <FormSection title={t("Package")}>
            <Controller
              control={control}
              name="packageSize"
              render={({ field: { onChange, value } }) => (
                <PackageSizeSelector
                  sizes={PACKAGE_SIZES}
                  selected={value}
                  onSelect={onChange}
                />
              )}
            />
            <Controller
              control={control}
              name="packageWeight"
              rules={{
                validate: (value) =>
                  !value || validateWeight(value, getValues("packageSize")),
              }}
              render={({
                field: { onChange, onBlur, value },
                fieldState: { error },
              }) => (
                <InputField
                  label={t("Package weight")}
                  placeholder={
                    watched.packageSize
                      ? t("Enter weight (max {max} kg)", { max: MAX_WEIGHT_KG[watched.packageSize ?? ""] })
                      : t("Select a size first")
                  }
                  value={value}
                  error={error?.message}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  keyboardType="decimal-pad"
                  suffix="kg"
                />
              )}
            />
            <Controller
              control={control}
              name="packageTypes"
              render={({ field: { onChange, value } }) => (
                <PackageTypeSelector
                  label={t("Package type")}
                  hint={t("Choose all that apply")}
                  types={PACKAGE_TYPES}
                  selected={value}
                  onSelect={(typeId) => {
                    const updated = value.includes(typeId)
                      ? value.filter((t) => t !== typeId)
                      : [...value, typeId];
                    onChange(updated);
                  }}
                />
              )}
            />
          </FormSection>

          {/* Estimated price */}
          {breakdown && (
            <Card>
              <Text accessibilityRole="header" style={formStyles.sectionTitle}>
                {t("Estimated price")}
              </Text>
              <View style={s.breakdownRows}>
                <BreakdownRow label={t("Base fee")} value={breakdown.baseFee} />
                <BreakdownRow
                  label={t("Size, {size}", { size: t(watched.packageSize ?? "") })}
                  value={breakdown.sizeFee}
                />
                {breakdown.weightFee > 0 && (
                  <BreakdownRow
                    label={t("Weight, {weight} kg", { weight })}
                    value={breakdown.weightFee}
                  />
                )}
                {breakdown.typeFee > 0 && (
                  <BreakdownRow
                    label={t("Type surcharge")}
                    value={breakdown.typeFee}
                  />
                )}
                {hasDistance && (
                  <BreakdownRow
                    label={t("Distance, {km} km", { km: Number(breakdown.distanceKm.toFixed(2)) })}
                    value={breakdown.distanceFee}
                  />
                )}
              </View>
              {hasDistance ? null : (
                <Notice icon="navigate-outline" style={s.withoutDistance}>
                  {from && to
                    ? t("We could not work out the distance, so it is not in this price yet.")
                    : t("Choose a pickup and a drop-off to add the distance to this price.")}
                </Notice>
              )}
            </Card>
          )}
        </Animated.View>
      </ScrollView>

      {/* ── Total and main action ── */}
      <BottomBar>
        {breakdown ? (
          <>
            <View style={s.totalBox}>
              <Text style={textStyles.small}>{hasDistance ? t("Estimated total") : t("Without the distance")}</Text>
              <Text style={s.totalValue}>${breakdown.total.toFixed(2)}</Text>
            </View>
            <Button
              label={t("Create delivery")}
              style={formStyles.submit}
              onPress={handleCreateDelivery}
            />
          </>
        ) : failed ? (
          <>
            <Text style={[s.emptyEstimateText, s.failed]}>{t("We could not get the price")}</Text>
            <Button
              label={t("Try again")}
              variant="secondary"
              icon="refresh"
              onPress={() => setAttempt((n) => n + 1)}
            />
          </>
        ) : (
          <View style={s.emptyEstimate}>
            <MaterialIcons
              name="calculate"
              size={20}
              color={colors.text.placeholder}
            />
            <Text style={s.emptyEstimateText}>
              {refused
                ? t("Choose another address to see the estimate")
                : missing
                  ? t("{what} to see the estimate", { what: missing })
                  : t("Getting price…")}
            </Text>
          </View>
        )}
      </BottomBar>
    </KeyboardSpace>
  );
}

// ── Breakdown row ─────────────────────────────────────────────────────────────

function BreakdownRow({ label, value }: { label: string; value: number }) {
  return (
    <View style={s.breakdownRow}>
      <Text style={s.breakdownLabel}>{label}</Text>
      <Text style={s.breakdownValue}>${value.toFixed(2)}</Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  cards: {
    gap: 12,
  },
  breakdownRows: {
    gap: 8,
    marginTop: 12,
  },
  withoutDistance: {
    marginTop: 12,
  },
  failed: {
    flex: 1,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 16,
  },
  breakdownLabel: {
    ...textStyles.label,
    flexShrink: 1,
    fontWeight: "400",
    color: colors.text.muted,
  },
  breakdownValue: {
    ...textStyles.label,
    textAlign: "right",
  },
  totalBox: {
    minWidth: 84,
  },
  totalValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
    color: colors.text.primary,
  },
  emptyEstimate: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 52,
  },
  emptyEstimateText: {
    ...textStyles.small,
    flexShrink: 1,
  },
});
