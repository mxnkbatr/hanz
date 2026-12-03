import { useState } from "react";
import { TextInput, View, type TextInputProps } from "react-native";

import { radius, space, useTheme } from "@/theme";
import { Txt } from "./ui";

export function Field({ label, error, ...rest }: TextInputProps & { label: string; error?: string }) {
  const c = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Txt v="caption" muted>
        {label}
      </Txt>
      <TextInput
        placeholderTextColor={c.muted}
        selectionColor={c.seal}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{
          height: 54,
          borderRadius: radius.md,
          paddingHorizontal: space.lg,
          fontSize: 17,
          color: c.ink,
          backgroundColor: c.card,
          borderWidth: 1.5,
          borderColor: error ? c.seal : focus ? c.ink : c.line,
        }}
        {...rest}
      />
      {error ? (
        <Txt v="caption" color={c.seal}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}
