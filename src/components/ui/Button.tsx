import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useThemeColors, Spacing, BorderRadius, Typography } from '../../constants/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
}) => {
  const colors = useThemeColors();
  const isActionDisabled = disabled || loading;

  const getContainerStyle = (): ViewStyle => {
    let base: ViewStyle = styles.base;

    // Size
    if (size === 'sm') base = { ...base, paddingVertical: 8, paddingHorizontal: 12 };
    if (size === 'lg') base = { ...base, paddingVertical: 16, paddingHorizontal: 24 };

    // Variant
    switch (variant) {
      case 'secondary':
        base = { ...base, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border };
        break;
      case 'outline':
        base = { ...base, backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.primary };
        break;
      case 'danger':
        base = { ...base, backgroundColor: colors.danger };
        break;
      case 'primary':
      default:
        base = { ...base, backgroundColor: colors.primary };
        break;
    }

    if (isActionDisabled) {
      base = { ...base, opacity: 0.6 };
    }

    return base;
  };

  const getTextStyle = (): TextStyle => {
    let base: TextStyle = { ...Typography.button };

    if (size === 'sm') base = { ...base, fontSize: 13 };
    if (size === 'lg') base = { ...base, fontSize: 17 };

    switch (variant) {
      case 'secondary':
        base = { ...base, color: colors.textPrimary };
        break;
      case 'outline':
        base = { ...base, color: colors.primary };
        break;
      case 'danger':
        base = { ...base, color: '#FFFFFF' };
        break;
      case 'primary':
      default:
        base = { ...base, color: colors.textInverse };
        break;
    }

    return base;
  };

  return (
    <TouchableOpacity
      style={[getContainerStyle(), style]}
      onPress={onPress}
      disabled={isActionDisabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'outline' || variant === 'secondary' ? colors.primary : colors.textInverse}
        />
      ) : (
        <Text style={[getTextStyle(), textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
});
