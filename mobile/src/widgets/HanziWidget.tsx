// iOS home-screen / lock-screen widget: "Өдрийн ханз" (word of the day).
// Widget code runs in the widget extension, isolated from the app: no hooks,
// no imports used inside, no module-level constants. Everything it shows
// comes in as props from src/lib/widget-sync.ios.ts.
import { HStack, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { containerBackground, font, foregroundStyle, kerning, lineLimit, minimumScaleFactor, padding, widgetURL } from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

export type HanziWidgetProps = {
  hanzi: string;
  pinyin: string;
  meaning: string;
  label: string;
  streak: number;
};

function HanziWidget(props: HanziWidgetProps, env: WidgetEnvironment) {
  "widget";
  const seal = "#E3262B";
  const ink = env.colorScheme === "dark" ? "#F4EFE6" : "#1B1A17";
  const muted = env.colorScheme === "dark" ? "#A39D92" : "#6B675F";
  const paper = env.colorScheme === "dark" ? "#1C1A17" : "#FAF7F2";
  const link = widgetURL("hanz://game/cards");

  if (env.widgetFamily === "accessoryRectangular") {
    return (
      <VStack alignment="leading" spacing={0} modifiers={[containerBackground(paper, "widget"), link]}>
        <Text modifiers={[font({ size: 24, weight: "bold" }), lineLimit(1), minimumScaleFactor(0.6)]}>{props.hanzi}</Text>
        <Text modifiers={[font({ size: 13, weight: "semibold" }), lineLimit(1)]}>{props.pinyin}</Text>
        <Text modifiers={[font({ size: 12 }), lineLimit(1)]}>{props.meaning}</Text>
      </VStack>
    );
  }

  if (env.widgetFamily === "accessoryInline") {
    return <Text modifiers={[link]}>{`${props.hanzi} ${props.pinyin} · ${props.meaning}`}</Text>;
  }

  if (env.widgetFamily === "systemMedium") {
    return (
      <HStack spacing={14} modifiers={[containerBackground(paper, "widget"), padding({ all: 4 }), link]}>
        <VStack spacing={2}>
          <Text modifiers={[font({ size: 64, weight: "heavy" }), foregroundStyle(ink), lineLimit(1), minimumScaleFactor(0.4)]}>{props.hanzi}</Text>
        </VStack>
        <VStack alignment="leading" spacing={4}>
          <HStack spacing={6}>
            <Text modifiers={[font({ size: 11, weight: "heavy" }), foregroundStyle(seal), kerning(1.2)]}>{props.label}</Text>
            <Spacer />
            <Text modifiers={[font({ size: 11, weight: "bold" }), foregroundStyle(muted)]}>{props.streak > 0 ? `🔥 ${props.streak}` : "汉"}</Text>
          </HStack>
          <Spacer />
          <Text modifiers={[font({ size: 20, weight: "bold" }), foregroundStyle(seal), lineLimit(1), minimumScaleFactor(0.6)]}>{props.pinyin}</Text>
          <Text modifiers={[font({ size: 15, weight: "semibold" }), foregroundStyle(ink), lineLimit(2)]}>{props.meaning}</Text>
          <Spacer />
        </VStack>
      </HStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={2} modifiers={[containerBackground(paper, "widget"), link]}>
      <HStack>
        <Text modifiers={[font({ size: 10, weight: "heavy" }), foregroundStyle(seal), kerning(1)]}>{props.label}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 10, weight: "bold" }), foregroundStyle(muted)]}>{props.streak > 0 ? `🔥${props.streak}` : "汉"}</Text>
      </HStack>
      <Spacer />
      <Text modifiers={[font({ size: 46, weight: "heavy" }), foregroundStyle(ink), lineLimit(1), minimumScaleFactor(0.4)]}>{props.hanzi}</Text>
      <Text modifiers={[font({ size: 15, weight: "bold" }), foregroundStyle(seal), lineLimit(1), minimumScaleFactor(0.6)]}>{props.pinyin}</Text>
      <Text modifiers={[font({ size: 12, weight: "medium" }), foregroundStyle(muted), lineLimit(1), minimumScaleFactor(0.7)]}>{props.meaning}</Text>
    </VStack>
  );
}

export default createWidget<HanziWidgetProps>("HanziWidget", HanziWidget, {
  hanzi: "你好",
  pinyin: "nǐ hǎo",
  meaning: "сайн байна уу",
  label: "ӨДРИЙН ХАНЗ",
  streak: 0,
});
