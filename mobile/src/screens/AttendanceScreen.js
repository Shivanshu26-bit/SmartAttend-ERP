import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';
import Card from '../components/Card';
import api from '../services/api';

export default function AttendanceScreen() {
  const { data: records, isLoading } = useQuery({
    queryKey: ['attendanceRecords'],
    queryFn: async () => {
      const res = await api.get('/attendance/records');
      return res.data?.data || res.data || [];
    },
  });

  const getOverallPercentage = () => {
    if (!records || records.length === 0) return 0;
    const present = records.filter(r => r.status === 'PRESENT').length;
    return Math.round((present / records.length) * 100);
  };

  // Group records by Course
  const getSubjectBreakdown = () => {
    if (!records) return [];
    const subjects = {};

    records.forEach(r => {
      const courseTitle = r.courseAllocation?.course?.title || r.attendanceSession?.course?.title || 'Other Course';
      if (!subjects[courseTitle]) {
        subjects[courseTitle] = { attended: 0, total: 0 };
      }
      subjects[courseTitle].total += 1;
      if (r.status === 'PRESENT') {
        subjects[courseTitle].attended += 1;
      }
    });

    return Object.entries(subjects).map(([subject, stats]) => ({
      subject,
      percentage: Math.round((stats.attended / stats.total) * 100),
      attended: stats.attended,
      total: stats.total,
    }));
  };

  const subjectStats = getSubjectBreakdown();
  const overall = getOverallPercentage();

  return (
    <SafeAreaView style={styles.container}>
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <Text style={styles.title}>Attendance Analytics</Text>
          <Text style={styles.subtitle}>Real-time breakdown of your presence</Text>

          <Card style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Overall Attendance</Text>
            <Text style={styles.summaryValue}>{overall}%</Text>
            <Text style={[styles.summarySub, { color: overall >= 75 ? COLORS.accent : COLORS.error }]}>
              {overall >= 75 ? 'Safe. Proximity and presence verified.' : 'Alert: Minimum required is 75.0%'}
            </Text>
          </Card>

          <Text style={styles.sectionTitle}>Subject Breakdown</Text>
          {subjectStats.length === 0 ? (
            <Text style={styles.emptyText}>No attendance records recorded yet.</Text>
          ) : (
            subjectStats.map((sub) => (
              <Card key={sub.subject} style={styles.subjectCard}>
                <View style={styles.subjectHeader}>
                  <Text style={styles.subjectName}>{sub.subject}</Text>
                  <Text style={[styles.percentage, { color: sub.percentage >= 75 ? COLORS.primary : COLORS.error }]}>
                    {sub.percentage}%
                  </Text>
                </View>
                <View style={styles.progressContainer}>
                  <View style={[styles.progressBar, { width: `${sub.percentage}%`, backgroundColor: sub.percentage >= 75 ? COLORS.primary : COLORS.error }]} />
                </View>
                <Text style={styles.ratio}>
                  Attended {sub.attended} of {sub.total} classes
                </Text>
              </Card>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  summaryCard: {
    alignItems: 'center',
    padding: SPACING.lg,
  },
  summaryLabel: {
    ...TYPOGRAPHY.caption,
    textTransform: 'uppercase',
  },
  summaryValue: {
    fontSize: 48,
    fontWeight: '800',
    color: COLORS.primary,
    marginVertical: SPACING.xs,
  },
  summarySub: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  emptyText: {
    ...TYPOGRAPHY.bodySecondary,
    color: COLORS.textMuted,
  },
  subjectCard: {
    marginVertical: SPACING.xs,
  },
  subjectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  subjectName: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    flex: 1,
    marginRight: SPACING.sm,
  },
  percentage: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
  },
  progressContainer: {
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    marginBottom: SPACING.sm,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
  },
  ratio: {
    ...TYPOGRAPHY.caption,
  },
});
