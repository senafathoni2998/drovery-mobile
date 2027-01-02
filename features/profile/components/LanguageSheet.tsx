import React from "react";
import { View } from "react-native";
import { MenuRow, Sheet } from "@/components/ui";
import { useLanguage } from "@/contexts/LanguageContext";
import { LANGUAGES, t, type Language } from "@/i18n";

/** Each language under its own name, for who cannot read the one that is on now. */
export function LanguageSheet({ onClose }: { onClose: () => void }) {
  const { language, choose } = useLanguage();
  return (
    <Sheet visible onClose={onClose} title={t("Language")}>
      {(Object.entries(LANGUAGES) as [Language, string][]).map(([code, name], index) => (
        <MenuRow
          key={code}
          first={index === 0}
          icon={code === language ? "checkmark-circle" : "ellipse-outline"}
          title={name}
          right={<View />}
          onPress={() => {
            onClose();
            if (code !== language) choose(code);
          }}
        />
      ))}
    </Sheet>
  );
}
