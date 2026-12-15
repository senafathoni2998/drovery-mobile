import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { BottomBar, Button, Text } from "@/components/ui";
import { styles } from "./CreateDeliveryScreen.styles";
import type {
  CreateDeliveryFormData,
  PackageType,
} from "./CreateDeliveryScreen.types";
import {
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
  SwapButton,
} from "./components";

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

// TODO: replace with value from user profile store
const USER_DEFAULT_ADDRESS =
  "Jalan Ahmad Yani 1 No. 77 RT 12 RW 13, Tanjung Duren, Jakarta";

export function CreateDeliveryScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const params = useLocalSearchParams<{
    from?: string;
    to?: string;
    packageSize?: string;
    packageWeight?: string;
    packageTypes?: string;
  }>();

  const prefill = {
    from: params.from ?? "",
    to: params.to ?? "",
    packageSize: params.packageSize ?? "",
    packageWeight: params.packageWeight ?? "",
    packageTypes: params.packageTypes ? (JSON.parse(params.packageTypes) as string[]) : [] as string[],
  };

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<CreateDeliveryFormData>({
    defaultValues: {
      from: prefill.from,
      to: prefill.to,
      receiver: "",
      packages: "",
      packageSize: prefill.packageSize,
      packageWeight: prefill.packageWeight,
      pickupDate: "",
      pickupTime: "",
      packageTypes: prefill.packageTypes,
    },
    mode: "onTouched",
  });

  const scrollViewRef = useRef<ScrollView>(null);
  const sectionY = useRef<Record<string, number>>({
    location: 0,
    receiver: 0,
    packageDetails: 0,
    packageTypes: 0,
    pickupSchedule: 0,
  });

  useEffect(() => {
    const values = getValues();
    let targetSection: string | null = null;
    if (!values.from || !values.to) targetSection = "location";
    else if (!values.receiver) targetSection = "receiver";
    else if (!values.packages || !values.packageSize || !values.packageWeight) targetSection = "packageDetails";
    else if (!values.packageTypes.length) targetSection = "packageTypes";
    else if (!values.pickupDate || !values.pickupTime) targetSection = "pickupSchedule";

    if (targetSection) {
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({
          y: sectionY.current[targetSection!],
          animated: true,
        });
      }, 400);
    }
  }, []);

  const selectedSize = watch("packageSize");

  const handleSwap = () => {
    const { from, to } = getValues();
    setValue("from", to, { shouldValidate: true });
    setValue("to", from, { shouldValidate: true });
  };

  const onSubmit = (data: CreateDeliveryFormData) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      router.push({
        pathname: "/delivery-confirmation",
        params: {
          from: data.from,
          to: data.to,
          receiver: data.receiver,
          packages: data.packages,
          packageSize: data.packageSize,
          packageWeight: data.packageWeight,
          pickupDate: data.pickupDate,
          pickupTime: data.pickupTime,
          packageTypes: JSON.stringify(data.packageTypes),
        },
      });
    }, 600);
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <FormHeader title="New delivery" onBack={() => router.back()} />

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[styles.formCard, styles.scrollContent]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Route */}
        <View onLayout={(e) => { sectionY.current.location = e.nativeEvent.layout.y; }}>
          <FormSection title="Route" action={<SwapButton onPress={handleSwap} />}>
            <View>
              <Controller
                control={control}
                name="from"
                rules={{ required: "Pickup location is required" }}
                render={({ field: { onChange, value } }) => (
                  <LocationPickerField
                    kind="pickup"
                    label="Pickup"
                    modalTitle="Pickup location"
                    placeholder="Select pickup location"
                    value={value}
                    error={errors.from?.message}
                    onChange={onChange}
                    editable={!loading}
                    userAddress={USER_DEFAULT_ADDRESS}
                  />
                )}
              />

              <Controller
                control={control}
                name="to"
                rules={{ required: "Destination is required" }}
                render={({ field: { onChange, value } }) => (
                  <LocationPickerField
                    kind="dropoff"
                    label="Drop-off"
                    modalTitle="Drop-off location"
                    placeholder="Select destination"
                    value={value}
                    error={errors.to?.message}
                    onChange={onChange}
                    editable={!loading}
                    userAddress={USER_DEFAULT_ADDRESS}
                  />
                )}
              />
            </View>
          </FormSection>
        </View>

        {/* Receiver */}
        <View onLayout={(e) => { sectionY.current.receiver = e.nativeEvent.layout.y; }}>
          <FormSection title="Receiver">
            <Controller
              control={control}
              name="receiver"
              rules={{ required: "Receiver name is required" }}
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label="Receiver name"
                  placeholder="Enter receiver name"
                  value={value}
                  error={errors.receiver?.message}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  editable={!loading}
                />
              )}
            />
          </FormSection>
        </View>

        {/* Package */}
        <View
          onLayout={(e) => {
            sectionY.current.packageDetails = e.nativeEvent.layout.y;
            sectionY.current.packageTypes = e.nativeEvent.layout.y;
          }}
        >
          <FormSection title="Package">
            <Controller
              control={control}
              name="packages"
              rules={{ required: "Package description is required" }}
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label="Package description"
                  placeholder="Describe your packages"
                  value={value}
                  error={errors.packages?.message}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  editable={!loading}
                />
              )}
            />

            <Controller
              control={control}
              name="packageSize"
              rules={{ required: "Package size is required" }}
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
                required: "Package weight is required",
                validate: (v) => validateWeight(v, getValues("packageSize")),
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label="Package weight"
                  placeholder={
                    selectedSize
                      ? `Enter weight (max ${MAX_WEIGHT_KG[selectedSize]} kg)`
                      : "Select a size first"
                  }
                  value={value}
                  error={errors.packageWeight?.message}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  editable={!loading}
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
                  v.length > 0 || "Select at least one package type",
              }}
              render={({ field: { onChange, value } }) => (
                <View style={styles.inputGroup}>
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
        <View onLayout={(e) => { sectionY.current.pickupSchedule = e.nativeEvent.layout.y; }}>
          <FormSection title="Pickup time">
            <View style={styles.row}>
              <View style={styles.halfWidth}>
                <Controller
                  control={control}
                  name="pickupDate"
                  rules={{
                    required: "Pickup date is required",
                    validate: (v) => validatePickupDate(v),
                  }}
                  render={({ field: { onChange, value } }) => (
                    <DateTimePickerField
                      mode="date"
                      icon="calendar-month"
                      label="Date"
                      placeholder="Select date"
                      value={value}
                      error={errors.pickupDate?.message}
                      onChange={(v) => {
                        onChange(v);
                        // re-validate time whenever date changes
                        if (getValues("pickupTime")) trigger("pickupTime");
                      }}
                      editable={!loading}
                    />
                  )}
                />
              </View>
              <View style={styles.halfWidth}>
                <Controller
                  control={control}
                  name="pickupTime"
                  rules={{
                    required: "Pickup time is required",
                    validate: (v) => validatePickupTime(v, getValues("pickupDate")),
                  }}
                  render={({ field: { onChange, value } }) => (
                    <DateTimePickerField
                      mode="time"
                      icon="schedule"
                      label="Time"
                      placeholder="Select time"
                      value={value}
                      error={errors.pickupTime?.message}
                      onChange={onChange}
                      editable={!loading}
                    />
                  )}
                />
              </View>
            </View>
          </FormSection>
        </View>
      </ScrollView>

      <BottomBar>
        <Button
          label="Create delivery"
          style={styles.submit}
          loading={loading}
          onPress={handleSubmit(onSubmit)}
        />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}
