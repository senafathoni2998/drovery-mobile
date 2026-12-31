import { colors, textStyles } from "@/styles/common";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Animated, BottomBar, Button, Card, Notice, Text } from "@/components/ui";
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
import type { PackageType } from "../CreateDeliveryScreen/CreateDeliveryScreen.types";
import { MAX_WEIGHT_KG, validateWeight } from "../CreateDeliveryScreen/validators";
import { routeProblem } from "../../utils/routeProblem";
import { parseWeight } from "../../utils/weight";
import { pricingApi } from "../../services/pricingApi";
import type { PriceEstimate } from "@/services/api/types";
import type { PriceEstimationFormData } from "./pricing";

// ── Constants ─────────────────────────────────────────────────────────────────

const PACKAGE_TYPES: PackageType[] = [
  { id: "food", label: "Food", icon: "restaurant" },
  { id: "document", label: "Document", icon: "description" },
  { id: "fragile", label: "Fragile", icon: "wine-bar" },
  { id: "electronics", label: "Electronics", icon: "devices" },
  { id: "clothing", label: "Clothing", icon: "checkroom" },
  { id: "healthcare", label: "Healthcare", icon: "medical-services" },
  { id: "other", label: "Other", icon: "category" },
];

const PACKAGE_SIZES = ["Small", "Medium", "Large", "XL"] as const;

// ── Component ─────────────────────────────────────────────────────────────────

export function PriceEstimationScreen() {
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

  const watched = useWatch({ control });
  const weight = parseWeight(watched.packageWeight ?? "") ?? 0;
  const [apiBreakdown, setApiBreakdown] = useState<PriceEstimate | null>(null);
  const [estimating, setEstimating] = useState(false);

  // The server is the ONLY source. There used to be a calcBreakdownLocal fallback
  // here, and it had no distance term at all — so on every keystroke, and forever
  // after any failed request, this screen showed a total missing the largest
  // component of the price. Its twin on the confirm screen (calcPrice) was deleted
  // for the same reason; a screen whose entire job is showing a price must not
  // invent one.
  const breakdown = apiBreakdown;

  // Fetch price from API when size/weight/types or the addresses change.
  // Sending the addresses lets the backend price the flight distance too.
  React.useEffect(() => {
    const size = watched.packageSize;
    const types = watched.packageTypes;
    if (!size || !types?.length) {
      setApiBreakdown(null);
      return;
    }
    // An answer for what was typed a moment ago must not replace the current one.
    let cancelled = false;
    setEstimating(true);
    pricingApi
      .estimate({
        packageSize: size,
        packageWeight: weight,
        packageTypes: types,
        fromAddress: watched.from || undefined,
        toAddress: watched.to || undefined,
      })
      .then((quote) => {
        if (!cancelled) setApiBreakdown(quote);
      })
      // Left null on failure: the UI shows a retry-able empty state rather than a
      // fabricated number.
      .catch(() => {
        if (!cancelled) setApiBreakdown(null);
      })
      .finally(() => {
        if (!cancelled) setEstimating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    watched.packageSize,
    weight,
    watched.packageTypes,
    watched.from,
    watched.to,
  ]);

  const distanceFee =
    apiBreakdown && "distanceFee" in apiBreakdown ? apiBreakdown.distanceFee : 0;
  const distanceKm =
    apiBreakdown && "distanceKm" in apiBreakdown ? apiBreakdown.distanceKm : 0;

  // A size alone is no longer enough to claim we have an estimate — the number has to
  // have come back from the server. This was previously true the moment a size was
  // picked, which is what let the local fallback's distance-free total render as if
  // it were a real quote.
  // And not for a route that cannot be flown: the server still puts a total on it.
  const problem = breakdown ? routeProblem(breakdown) : null;
  const refused = !!problem && !problem.temporary;
  const hasEstimate = !!watched.packageSize && breakdown !== null && !refused;

  const handleCreateDelivery = () => {
    router.push({
      pathname: "/create-delivery",
      params: {
        from: watched.from ?? "",
        to: watched.to ?? "",
        packageSize: watched.packageSize ?? "",
        packageWeight: watched.packageWeight ?? "",
        packageTypes: JSON.stringify(watched.packageTypes ?? []),
      },
    });
  };

  const handleSwap = () => {
    const { from, to } = getValues();
    setValue("from", to);
    setValue("to", from);
  };

  return (
    <KeyboardAvoidingView
      style={formStyles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <FormHeader title="Price estimate" onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={[formStyles.formCard, formStyles.scrollContent]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          entering={FadeInDown.delay(100).duration(500)}
          style={s.cards}
        >
          {/* Route */}
          <FormSection title="Route" action={<SwapButton onPress={handleSwap} />}>
            <View>
              <Controller
                control={control}
                name="from"
                render={({ field: { onChange, value } }) => (
                  <LocationPickerField
                    kind="pickup"
                    label="Pickup"
                    modalTitle="Pickup location"
                    placeholder="Select pickup location"
                    value={value}
                    onChange={onChange}
                  />
                )}
              />
              <Controller
                control={control}
                name="to"
                render={({ field: { onChange, value } }) => (
                  <LocationPickerField
                    kind="dropoff"
                    label="Drop-off"
                    modalTitle="Drop-off location"
                    placeholder="Select destination"
                    value={value}
                    onChange={onChange}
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
          <FormSection title="Package">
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
                  label="Package weight"
                  placeholder={
                    watched.packageSize
                      ? `Enter weight (max ${MAX_WEIGHT_KG[watched.packageSize ?? ""]} kg)`
                      : "Select a size first"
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
                  label="Package type"
                  hint="Choose all that apply"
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
          {hasEstimate && (
            <Card>
              <Text accessibilityRole="header" style={formStyles.sectionTitle}>
                Estimated price
              </Text>
              <View style={s.breakdownRows}>
                <BreakdownRow label="Base fee" value={breakdown.baseFee} />
                <BreakdownRow
                  label={`Size, ${watched.packageSize}`}
                  value={breakdown.sizeFee}
                />
                {breakdown.weightFee > 0 && (
                  <BreakdownRow
                    label={`Weight, ${weight} kg`}
                    value={breakdown.weightFee}
                  />
                )}
                {breakdown.typeFee > 0 && (
                  <BreakdownRow
                    label="Type surcharge"
                    value={breakdown.typeFee}
                  />
                )}
                {distanceFee > 0 && (
                  <BreakdownRow
                    label={`Distance, ${distanceKm.toFixed(2)} km`}
                    value={distanceFee}
                  />
                )}
              </View>
            </Card>
          )}
        </Animated.View>
      </ScrollView>

      {/* ── Total and main action ── */}
      <BottomBar>
        {hasEstimate ? (
          <>
            <View style={s.totalBox}>
              <Text style={textStyles.small}>Estimated total</Text>
              <Text style={s.totalValue}>${breakdown.total.toFixed(2)}</Text>
            </View>
            <Button
              label="Create delivery"
              style={formStyles.submit}
              onPress={handleCreateDelivery}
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
                ? "Choose another address to see the estimate"
                : "Select a package size to see the estimate"}
            </Text>
          </View>
        )}
      </BottomBar>
    </KeyboardAvoidingView>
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
