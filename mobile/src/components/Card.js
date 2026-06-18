import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS, SPACING, LAYOUT, SHADOWS } from '../theme';

export default function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.borderRadius,
    padding: SPACING.md,
    marginVertical: SPACING.sm,
    ...SHADOWS.soft,
  },
});
