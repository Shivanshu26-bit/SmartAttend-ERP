import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';
import Button from '../components/Button';
import Card from '../components/Card';
import { useAuthStore } from '../store/useAuthStore';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.[0] || 'S'}</Text>
          </View>
          <Text style={styles.name}>{user?.name || 'Student'}</Text>
          <Text style={styles.email}>{user?.email || 'student@university.edu'}</Text>
        </View>

        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Roll Number</Text>
            <Text style={styles.value}>SA-2026-089</Text>
          </View>
          <View style={[styles.infoRow, styles.border]}>
            <Text style={styles.label}>Department</Text>
            <Text style={styles.value}>Computer Science & Eng.</Text>
          </View>
          <View style={[styles.infoRow, styles.border]}>
            <Text style={styles.label}>Academic Year</Text>
            <Text style={styles.value}>3rd Year (Semester 6)</Text>
          </View>
        </Card>

        <Button
          title="Sign Out"
          onPress={logout}
          variant="outline"
          style={styles.logoutBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: 'bold',
  },
  name: {
    ...TYPOGRAPHY.h2,
  },
  email: {
    ...TYPOGRAPHY.bodySecondary,
    marginTop: 4,
  },
  infoCard: {
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
  },
  border: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
    marginTop: SPACING.sm,
  },
  label: {
    ...TYPOGRAPHY.bodySecondary,
    fontWeight: '600',
  },
  value: {
    ...TYPOGRAPHY.body,
    fontWeight: '500',
  },
  logoutBtn: {
    borderColor: COLORS.error,
  },
});
