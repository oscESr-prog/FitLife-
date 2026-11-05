import React from 'react';
import {
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
} from 'react-native';
import { useThemeColors, Spacing } from '../../constants/theme';

interface QuickPromptChipsProps {
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

const QUICK_PROMPTS = [
  { label: '🥩 ¿Cómo calculo mis proteínas?', prompt: '¿Cómo alcanzo mi meta de proteínas diarias?' },
  { label: '🌙 Ideas de cena ligera', prompt: 'Dame 3 ideas de cena saludable y ligera' },
  { label: '⚡ ¿Qué comer pre-entreno?', prompt: '¿Qué me recomiendas comer antes de entrenar?' },
  { label: '🔥 Tips para perder grasa', prompt: '¿Qué estrategia segura me recomiendas para perder grasa?' },
  { label: '🏋️ Rutina de cuerpo completo', prompt: 'Recomiéndame una rutina efectiva de ejercicio' },
];

export const QuickPromptChips: React.FC<QuickPromptChipsProps> = ({
  onSelectPrompt,
  disabled = false,
}) => {
  const colors = useThemeColors();

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {QUICK_PROMPTS.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={[
              styles.chip,
              {
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
                opacity: disabled ? 0.5 : 1,
              },
            ]}
            onPress={() => onSelectPrompt(item.prompt)}
            disabled={disabled}
            activeOpacity={0.75}
          >
            <Text style={[styles.chipText, { color: colors.textPrimary }]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingVertical: Spacing.xs,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
