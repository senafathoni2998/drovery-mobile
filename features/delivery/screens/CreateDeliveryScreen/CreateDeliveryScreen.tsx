import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import { Controller, useForm, type FieldErrors } from "react-hook-form";
import {
  type LayoutChangeEvent,
  ScrollView,
  View,
} from "react-native";
import { BottomBar, Button, KeyboardSpace, Text, useFieldInView } from "@/components/ui";
import { styles } from "./CreateDeliveryScreen.styles";
import { useAddressShortcuts } from "@/features/addresses/hooks/useAddressShortcuts";
import { PACKAGE_SIZES, PACKAGE_TYPES } from "@/features/delivery/packageTypes";
import { draftParams, readDraft } from "@/features/delivery/utils/draft";
import { isOnAnotherClock, suggestedPickup } from "@/features/delivery/utils/jakartaTime";
import type { CreateDeliveryFormData } from "./CreateDeliveryScreen.types";
import {
  validatePhone,
  validateWeight,
  validatePickupDate,
  validatePickupTime,
  MAX_WEIGHT_KG,
} from "./validators";
import {
  DateTimePickerField,
  FormHeader,
  FormSection,
  InputField,
  LocationPickerField,
  PackageSizeSelector,
  PackageTypeSelector,
  PickupChoice,
  SwapButton,
} from "./components";
import { t } from "@/i18n";

/** The sections of the form, top to bottom, with the fields in each of them. */
const SECTIONS = {
  location: ["from", "to"],
  receiver: ["receiver", "receiverPhone"],
  package: ["packages", "packageSize", "packageWeight", "packageTypes"],
  pickup: ["pickupDate", "pickupTime"],
} as const;
type Section = keyof typeof SECTIONS;

export function CreateDeliveryScreen() {
  const router = useRouter();
  const draft = readDraft(useLocalSearchParams());
  const shortcuts = useAddressShortcuts();

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<CreateDeliveryFormData>({
    defaultValues: { ...draft, later: !!draft.pickupDate },
    mode: "onTouched",
  });

  const scrollViewRef = useRef<ScrollView>(null);
  const field = useFieldInView(scrollViewRef);
  const sectionY = useRef<Record<Section, number>>({ location: 0, receiver: 0, package: 0, pickup: 0 });
  const measure = (section: Section) => (e: LayoutChangeEvent) => {
    sectionY.current[section] = e.nativeEvent.layout.y;
  };
  const scrollTo = (section: Section) =>
    scrollViewRef.current?.scrollTo({ y: sectionY.current[section], animated: true });

  // Opens at the first thing that is still to be filled in.
  useEffect(() => {
    const values = getValues();
    const first = (Object.keys(SECTIONS) as Section[]).find(
      (section) =>
        section !== "pickup" &&
        SECTIONS[section].some((field) => field !== "receiverPhone" && !values[field].length),
    );
    if (!first || first === "location") return;
    const timer = setTimeout(() => scrollTo(first), 400);
    return () => clearTimeout(timer);
  }, [getValues]);

  const selectedSize = watch("packageSize");
  const later = watch("later");

  const handleSwap = () => {
    const { from, to } = getValues();
    setValue("from", to, { shouldValidate: !!to });
    setValue("to", from, { shouldValidate: !!from });
  };

  const chooseLater = (next: boolean) => {
    setValue("later", next);
    if (!next) return;
    if (!getValues("pickupDate")) {
      const { date, time } = suggestedPickup();
      setValue("pickupDate", date);
      setValue("pickupTime", time);
    }
    // The date and the time appear below this choice, which is the last thing on the screen.
    setTimeout(() => scrollTo("pickup"), 50);
  };

  const onSubmit = ({ later: isLater, ...data }: CreateDeliveryFormData) =>
    router.push({
      pathname: "/delivery-confirmation",
      params: draftParams(isLater ? data : { ...data, pickupDate: "", pickupTime: "" }),
    });

  // A field that is wrong can be above what is on the screen, and then the button seems dead.
  const onInvalid = (wrong: FieldErrors<CreateDeliveryFormData>) => {
    const first = (Object.keys(SECTIONS) as Section[]).find((section) =>
      SECTIONS[section].some((field) => wrong[field]),
    );
    if (first) scrollTo(first);
  };

  return (
    <KeyboardSpace style={styles.screen}>
      <FormHeader title={t("New delivery")} onBack={() => router.back()} />

      <ScrollView
        ref={scrollViewRef}
        {...field}
        contentContainerStyle={[styles.formCard, styles.scrollContent]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Route */}
        <View onLayout={measure("location")}>
          <FormSection title={t("Route")} action={<SwapButton onPress={handleSwap} />}>
            <View>
              <Controller
                control={control}
                name="from"
                rules={{ required: t("Pickup location is required") }}
                render={({ field: { onChange, value } }) => (
                  <LocationPickerField
                    kind="pickup"
                    label={t("Pickup")}
                    modalTitle={t("Pickup location")}
                    placeholder={t("Select pickup location")}
                    value={value}
                    error={errors.from?.message}
                    onChange={onChange}
                    shortcuts={shortcuts.filter(({ address }) => address !== watch("to"))}
                  />
                )}
              />

              <Controller
                control={control}
                name="to"
                rules={{
                  required: t("Destination is required"),
                  validate: (v) =>
                    v !== getValues("from") || t("Pickup and drop-off are the same address"),
                }}
                render={({ field: { onChange, value } }) => (
                  <LocationPickerField
                    kind="dropoff"
                    label={t("Drop-off")}
                    modalTitle={t("Drop-off location")}
                    placeholder={t("Select destination")}
                    value={value}
                    error={errors.to?.message}
                    onChange={onChange}
                    shortcuts={shortcuts.filter(({ address }) => address !== watch("from"))}
                  />
                )}
              />
            </View>
          </FormSection>
        </View>

        {/* Receiver */}
        <View onLayout={measure("receiver")}>
          <FormSection title={t("Receiver")}>
            <Controller
              control={control}
              name="receiver"
              rules={{ required: t("Receiver name is required") }}
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label={t("Receiver name")}
                  placeholder={t("Enter receiver name")}
                  value={value}
                  error={errors.receiver?.message}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
              )}
            />
            <Controller
              control={control}
              name="receiverPhone"
              rules={{ validate: validatePhone }}
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label={t("Phone number (optional)")}
                  placeholder="0812 3456 7890"
                  hint={t("To send them the link, and for support when the drone waits")}
                  value={value}
                  error={errors.receiverPhone?.message}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  keyboardType="phone-pad"
                />
              )}
            />
          </FormSection>
        </View>

        {/* Package */}
        <View onLayout={measure("package")}>
          <FormSection title={t("Package")}>
            <Controller
              control={control}
              name="packages"
              rules={{ required: t("Package description is required") }}
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label={t("Package description")}
                  placeholder={t("Describe your packages")}
                  value={value}
                  error={errors.packages?.message}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
              )}
            />

            <Controller
              control={control}
              name="packageSize"
              rules={{ required: t("Package size is required") }}
              render={({ field: { onChange, value } }) => (
                <PackageSizeSelector
                  sizes={PACKAGE_SIZES}
                  selected={value}
                  onSelect={onChange}
                  error={errors.packageSize?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="packageWeight"
              rules={{
                required: t("Package weight is required"),
                validate: (v) => validateWeight(v, getValues("packageSize")),
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label={t("Package weight")}
                  placeholder={
                    selectedSize
                      ? t("Enter weight (max {max} kg)", { max: MAX_WEIGHT_KG[selectedSize] })
                      : t("Select a size first")
                  }
                  value={value}
                  error={errors.packageWeight?.message}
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
              rules={{
                validate: (v) =>
                  v.length > 0 || t("Select at least one package type"),
              }}
              render={({ field: { onChange, value } }) => (
                <View style={styles.inputGroup}>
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
                  {errors.packageTypes && (
                    <Text style={styles.errorText}>
                      {errors.packageTypes.message}
                    </Text>
                  )}
                </View>
              )}
            />
          </FormSection>
        </View>

        {/* Pickup time */}
        <View onLayout={measure("pickup")}>
          <FormSection title={t("Pickup time")}>
            <PickupChoice later={later} onChange={chooseLater} />
            {later ? (
              <>
                <View style={styles.row}>
                  <View style={styles.halfWidth}>
                    <Controller
                      control={control}
                      name="pickupDate"
                      rules={{
                        required: t("Pickup date is required"),
                        validate: (v) => validatePickupDate(v),
                      }}
                      render={({ field: { onChange, value } }) => (
                        <DateTimePickerField
                          mode="date"
                          icon="calendar-month"
                          label={t("Date")}
                          placeholder={t("Select date")}
                          value={value}
                          error={errors.pickupDate?.message}
                          onChange={(v) => {
                            onChange(v);
                            // re-validate time whenever date changes
                            if (getValues("pickupTime")) trigger("pickupTime");
                          }}
                            />
                      )}
                    />
                  </View>
                  <View style={styles.halfWidth}>
                    <Controller
                      control={control}
                      name="pickupTime"
                      rules={{
                        required: t("Pickup time is required"),
                        validate: (v) => validatePickupTime(v, getValues("pickupDate")),
                      }}
                      render={({ field: { onChange, value } }) => (
                        <DateTimePickerField
                          mode="time"
                          icon="schedule"
                          label={t("Time")}
                          placeholder={t("Select time")}
                          value={value}
                          error={errors.pickupTime?.message}
                          onChange={onChange}
                            />
                      )}
                    />
                  </View>
                </View>
                {isOnAnotherClock() ? (
                  <Text style={styles.hint}>{t("In Jakarta time (WIB), where the drones fly.")}</Text>
                ) : null}
              </>
            ) : null}
          </FormSection>
        </View>
      </ScrollView>

      <BottomBar>
        <Button
          label={t("Continue")}
          style={styles.submit}
          onPress={handleSubmit(onSubmit, onInvalid)}
        />
      </BottomBar>
    </KeyboardSpace>
  );
}
