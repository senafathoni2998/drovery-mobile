import { t } from "@/i18n";
import { colors, palette, spacing, textStyles } from "@/styles/common";
import { MaterialIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
  LoadProblem,
  ScreenHeader,
  Sheet,
  Text,
  TextField,
  useBottomPadding,
} from "@/components/ui";
import { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useAddresses } from "@/features/addresses/hooks/useAddresses";
import type { SavedAddress } from "@/features/addresses/services/addressApi";
import { reasonOf } from "@/hooks/useLoaded";

// ── Component ─────────────────────────────────────────────────────────────────

export function AddressesScreen() {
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
    } catch (reason) {
      Alert.alert(t("Couldn't change the default"), reasonOf(reason));
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      t("Remove Address"),
      t("Are you sure you want to remove this address?"),
      [
        { text: t("Cancel"), style: "cancel" },
        {
          text: t("Remove"),
          style: "destructive",
          onPress: async () => {
            try {
              await remove(id);
            } catch (reason) {
              Alert.alert(t("Couldn't remove the address"), reasonOf(reason));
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
    } catch (reason) {
      Alert.alert(t("Couldn't save the address"), reasonOf(reason));
    } finally {
      setSaving(false);
    }
  };

  const showBar = !loading && !error;

  return (
    <View style={s.root}>
      <ScreenHeader title={t("Saved addresses")} />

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
          <LoadProblem what={t("your addresses")} reason={error} onRetry={refetch} />
        ) : data.length === 0 ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <EmptyState
              icon={({ color, size }) => <MaterialIcons name="location-on" color={color} size={size} />}
              title={t("No saved addresses")}
              message={t("Save your frequent addresses for faster deliveries.")}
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
          <Button label={t("Add address")} icon="add" onPress={openAdd} style={s.barButton} />
        </BottomBar>
      )}

      {/* ── Add / edit modal ── */}
      <Sheet
        visible={showModal}
        onClose={closeModal}
        title={editing ? t("Edit address") : t("Add new address")}
      >
        <View style={s.sheetFields}>
          <TextField
            label={t("Label")}
            placeholder={t("For example Home or Office")}
            value={label}
            onChangeText={(v) => {
              setLabel(v);
              setFormError(false);
            }}
            maxLength={50}
          />
          <TextField
            label={t("Address")}
            placeholder={t("Street, city, postal code")}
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
          <InlineError style={s.formError} message={t("Enter both a label and an address.")} />
        )}

        <View style={s.modalActions}>
          <Button
            label={t("Cancel")}
            variant="secondary"
            onPress={closeModal}
            disabled={saving}
            style={s.actionButton}
          />
          <Button
            label={editing ? t("Save changes") : t("Add address")}
            onPress={handleSave}
            loading={saving}
            style={s.actionButton}
          />
        </View>
      </Sheet>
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
            {item.isDefault && <Chip label={t("Default")} tone="success" />}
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
          label={t("Edit")}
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
            label={t("Set as default")}
            onPress={onSetDefault}
            style={s.cardActionButton}
          />
        )}
        <Button
          variant="text"
          size="sm"
          flush
          danger
          label={t("Remove")}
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
