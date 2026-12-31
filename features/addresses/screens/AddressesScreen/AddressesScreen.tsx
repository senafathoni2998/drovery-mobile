import { colors, commonStyles, palette, spacing, textStyles } from "@/styles/common";
import { MaterialIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Animated,
  BottomBar,
  Button,
  Card,
  Chip,
  EmptyState,
  IconBubble,
  InlineError,
  ScreenHeader,
  Text,
  TextField,
  useBottomPadding,
} from "@/components/ui";
import { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAddresses } from "@/features/addresses/hooks/useAddresses";
import type { SavedAddress } from "@/features/addresses/services/addressApi";

// ── Component ─────────────────────────────────────────────────────────────────

export function AddressesScreen() {
  const insets = useSafeAreaInsets();
  const { data, loading, error, refetch, create, update, setDefault, remove } =
    useAddresses();

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<SavedAddress | null>(null);
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(false);
  const listBottom = useBottomPadding();

  const openAdd = () => {
    setEditing(null);
    setLabel("");
    setAddress("");
    setFormError(false);
    setShowModal(true);
  };

  const openEdit = (item: SavedAddress) => {
    setEditing(item);
    setLabel(item.label);
    setAddress(item.address);
    setFormError(false);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    setLabel("");
    setAddress("");
    setFormError(false);
  };

  const handleSetDefault = async (id: string) => {
    try {
      await setDefault(id);
    } catch {
      Alert.alert("Error", "Failed to set default address");
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      "Remove Address",
      "Are you sure you want to remove this address?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await remove(id);
            } catch {
              Alert.alert("Error", "Failed to remove address");
            }
          },
        },
      ],
    );
  };

  const handleSave = async () => {
    const trimmedLabel = label.trim();
    const trimmedAddress = address.trim();
    if (!trimmedLabel || !trimmedAddress) {
      setFormError(true);
      return;
    }
    setFormError(false);
    try {
      setSaving(true);
      if (editing) {
        await update(editing.id, {
          label: trimmedLabel,
          address: trimmedAddress,
        });
      } else {
        await create({ label: trimmedLabel, address: trimmedAddress });
      }
      closeModal();
    } catch (err: any) {
      Alert.alert("Error", err?.message ?? "Failed to save address");
    } finally {
      setSaving(false);
    }
  };

  const showBar = !loading && !error;

  return (
    <View style={s.root}>
      <ScreenHeader title="Saved addresses" />

      <ScrollView
        testID="addresses-scroll"
        contentContainerStyle={[s.scrollContent, { paddingBottom: showBar ? spacing.lg : listBottom }]}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={s.loadingState}>
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          </View>
        ) : error ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <EmptyState
              icon="alert-circle-outline"
              title="Couldn't load addresses"
              message={error}
              actionLabel="Try again"
              onAction={refetch}
            />
          </Animated.View>
        ) : data.length === 0 ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <EmptyState
              icon={({ color, size }) => <MaterialIcons name="location-on" color={color} size={size} />}
              title="No saved addresses"
              message="Save your frequent addresses for faster deliveries."
            />
          </Animated.View>
        ) : (
          data.map((item, index) => (
            <Animated.View key={item.id} entering={FadeInRight.delay(index * 80).duration(400)}>
              <AddressCard
                item={item}
                onEdit={() => openEdit(item)}
                onSetDefault={() => handleSetDefault(item.id)}
                onDelete={() => handleDelete(item.id)}
              />
            </Animated.View>
          ))
        )}
      </ScrollView>

      {/* ── Add address button ── */}
      {showBar && (
        <BottomBar>
          <Button label="Add address" icon="add" onPress={openAdd} style={s.barButton} />
        </BottomBar>
      )}

      {/* ── Add / edit modal ── */}
      <Modal visible={showModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={commonStyles.scrim}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={[commonStyles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
            <View style={commonStyles.sheetHandle} />
            <Text accessibilityRole="header" style={commonStyles.sheetTitle}>
              {editing ? "Edit address" : "Add new address"}
            </Text>

            <View style={s.sheetFields}>
              <TextField
                label="Label"
                placeholder="For example Home or Office"
                value={label}
                onChangeText={(v) => {
                  setLabel(v);
                  setFormError(false);
                }}
                maxLength={50}
              />
              <TextField
                label="Address"
                placeholder="Street, city, postal code"
                value={address}
                onChangeText={(v) => {
                  setAddress(v);
                  setFormError(false);
                }}
                maxLength={500}
                multiline
              />
            </View>

            {formError && (
              <InlineError style={s.formError} message="Enter both a label and an address." />
            )}

            <View style={s.modalActions}>
              <Button
                label="Cancel"
                variant="secondary"
                onPress={closeModal}
                disabled={saving}
                style={s.actionButton}
              />
              <Button
                label={editing ? "Save changes" : "Add address"}
                onPress={handleSave}
                loading={saving}
                style={s.actionButton}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// ── AddressCard ───────────────────────────────────────────────────────────────

function AddressCard({
  item,
  onEdit,
  onSetDefault,
  onDelete,
}: {
  item: SavedAddress;
  onEdit: () => void;
  onSetDefault: () => void;
  onDelete: () => void;
}) {
  return (
    <Card style={s.card}>
      <View style={s.cardTop}>
        <IconBubble
          icon="location-outline"
          size={44}
          iconSize={22}
        />
        <View style={s.cardBody}>
          <View style={s.cardTitleRow}>
            <Text style={s.cardLabel} numberOfLines={1}>
              {item.label}
            </Text>
            {item.isDefault && <Chip label="Default" tone="success" />}
          </View>
          <Text style={s.cardAddress} numberOfLines={2}>
            {item.address}
          </Text>
        </View>
      </View>

      <View style={s.cardActions}>
        <Button
          variant="text"
          size="sm"
          flush
          label="Edit"
          icon="create-outline"
          color={colors.text.primary}
          onPress={onEdit}
          style={s.cardActionButton}
        />
        {!item.isDefault && (
          <Button
            variant="text"
            size="sm"
            flush
            label="Set as default"
            onPress={onSetDefault}
            style={s.cardActionButton}
          />
        )}
        <Button
          variant="text"
          size="sm"
          flush
          danger
          label="Remove"
          icon="trash-outline"
          onPress={onDelete}
          style={[s.cardActionButton, s.removeButton]}
        />
      </View>
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: spacing.xs,
  },
  loadingState: {
    alignItems: "center",
    paddingVertical: spacing.xxxl * 2,
  },
  barButton: {
    flex: 1,
  },
  // Card
  card: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingTop: 14,
    paddingBottom: spacing.sm,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardTitleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: spacing.sm,
    rowGap: spacing.xs,
  },
  cardLabel: {
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: colors.text.primary,
  },
  cardAddress: {
    ...textStyles.small,
    marginTop: 2,
    fontSize: 14,
    lineHeight: 20,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 20,
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: palette.hairline,
  },
  cardActionButton: {
    minWidth: 44,
  },
  removeButton: {
    marginLeft: "auto",
  },
  // Sheet
  sheetFields: {
    gap: 14,
    marginTop: 14,
  },
  formError: {
    marginTop: 10,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  actionButton: {
    flex: 1,
  },
});
