import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';
import Card from '../components/Card';

export default function DashboardScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.title}>University Dashboard</Text>
        <Text style={styles.subtitle}>Semester 6 Academic Summary</Text>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Upcoming Events</Text>
          <Text style={styles.eventText}>• Hackathon 2026: June 20, 2026</Text>
          <Text style={styles.eventText}>• Mid-Term Exams: July 05, 2026</Text>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Academic Standing</Text>
          <Text style={styles.statText}>GPA: 8.92 / 10.0</Text>
          <Text style={styles.statText}>Total Credits Earned: 124</Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContainer: {
    padding: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.h1,
  },
  subtitle: {
    ...TYPOGRAPHY.bodySecondary,
    marginBottom: SPACING.lg,
  },
  card: {
    padding: SPACING.md,
    marginVertical: SPACING.xs,
  },
  cardTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: SPACING.sm,
    color: COLORS.primary,
  },
  eventText: {
    ...TYPOGRAPHY.body,
    marginVertical: 4,
  },
  statText: {
    ...TYPOGRAPHY.body,
    marginVertical: 4,
    fontWeight: '600',
  },
});
