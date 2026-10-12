import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography } from '../../constants/theme';

interface BadgeProps {
  label: string;
  value?: string | number;
  color: string;
  backgroundColor?: string;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  value,
  color,
  backgroundColor,
  style,
}) => {
  const bg = backgroundColor || `${color}15`; // 15% opacity hex

  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[styles.label, { color }]}>{label}</Text>
      {value !== undefined && (
        <Text style={[styles.value, { color }]}>{value}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  label: {
    ...Typography.caption,
    fontWeight: '600',
  },
  value: {
    ...Typography.caption,
    fontWeight: '700',
  },
});
