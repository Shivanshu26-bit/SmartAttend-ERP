import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY, LAYOUT, SHADOWS } from '../theme';

export default function Button({ title, onPress, variant = 'primary', loading = false, style, textStyle }) {
  const isSecondary = variant === 'secondary';
  const isOutline = variant === 'outline';

  const buttonStyle = [
    styles.btn,
    isSecondary && styles.secondaryBtn,
    isOutline && styles.outlineBtn,
    style,
  ];

  const textStyles = [
    styles.text,
    isSecondary && styles.secondaryText,
    isOutline && styles.outlineText,
    textStyle,
  ];

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={loading ? null : onPress}
      style={buttonStyle}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color={isOutline ? COLORS.primary : '#FFFFFF'} />
      ) : (
        <Text style={textStyles}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    height: LAYOUT.touchTargetHeight,
    backgroundColor: COLORS.primary,
    borderRadius: LAYOUT.borderRadius,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    ...SHADOWS.soft,
  },
  secondaryBtn: {
    backgroundColor: COLORS.primaryLight,
    shadowOpacity: 0,
    elevation: 0,
  },
  outlineBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    shadowOpacity: 0,
    elevation: 0,
  },
  text: {
    ...TYPOGRAPHY.button,
  },
  secondaryText: {
    color: COLORS.primary,
  },
  outlineText: {
    color: COLORS.primary,
  },
});
