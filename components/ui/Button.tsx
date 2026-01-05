import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import React from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { ScalePressable } from './ScalePressable';
import { ThemedText } from './ThemedText';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<any>;
  disabled?: boolean;
}

export function Button({ title, onPress, variant = 'primary', style, textStyle, disabled }: ButtonProps) {
  return (
    <ScalePressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.container,
        styles[variant],
        disabled && styles.disabled,
        style
      ]}
    >
      <ThemedText
        variant="headline"
        weight="semibold"
        style={[
          styles.text,
          variant === 'ghost' && { color: Colors.text.secondary },
          variant === 'primary' && { color: '#000' }, // Dark text on light accent
          variant === 'danger' && { color: '#fff' },
          textStyle
        ]}
      >
        {title}
      </ThemedText>
    </ScalePressable>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: Layout.spacing.md,
    paddingHorizontal: Layout.spacing.lg,
    borderRadius: 100, // Pill shape
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: Colors.accent,
    // Apple buttons usually have no border, just fill
  },
  secondary: {
    backgroundColor: Colors.surfaceHighlight,
    // No border for secondary either, just surface fill
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: Colors.danger,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    textAlign: 'center',
  }
});
