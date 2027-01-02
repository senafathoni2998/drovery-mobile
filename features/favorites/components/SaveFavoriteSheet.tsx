import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Sheet, TextField } from "@/components/ui";
import { favoriteApi } from "@/features/favorites/services/favoriteApi";
import { reasonOf } from "@/hooks/useLoaded";

interface SaveFavoriteSheetProps {
  deliveryId: string;
  /** What it is called unless the customer has something better. */
  suggestion: string;
  onSaved: () => void;
  onClose: () => void;
}

/** Keeps a delivery under a name, to order it again without the form. Drawn while it is open. */
export function SaveFavoriteSheet({ deliveryId, suggestion, onSaved, onClose }: SaveFavoriteSheetProps) {
  const [name, setName] = useState(suggestion.slice(0, 80));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    const label = name.trim();
    if (!label) return setError("Give it a name");
    setError(null);
    setSaving(true);
    try {
      await favoriteApi.create({ label, deliveryId });
      onSaved();
    } catch (failure) {
      setError(reasonOf(failure));
      setSaving(false);
    }
  };

  return (
    <Sheet visible onClose={onClose} title="Save to favorites">
      <View style={s.fields}>
        <TextField
          label="Name"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setError(null);
          }}
          maxLength={80}
          error={error ?? undefined}
          hint="The addresses, the receiver and the package are kept with it."
          returnKeyType="done"
          onSubmitEditing={handleSave}
        />
        <Button label="Save" icon="heart-outline" loading={saving} onPress={handleSave} />
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  fields: {
    gap: 18,
    marginTop: 14,
  },
});
