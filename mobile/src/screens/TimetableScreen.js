import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';
import Card from '../components/Card';
import api from '../services/api';

export default function TimetableScreen() {
  const { data: entries, isLoading } = useQuery({
    queryKey: ['myTimetableEntries'],
    queryFn: async () => {
      const res = await api.get('/timetables/my-timetable');
      return res.data?.data || res.data || [];
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <Text style={styles.title}>Daily Timetable</Text>
          <Text style={styles.subtitle}>Your scheduled lectures and classes</Text>

          {entries.length === 0 ? (
            <Text style={styles.emptyText}>No classes scheduled in your timetable.</Text>
          ) : (
            entries.map((item, idx) => (
              <Card key={item._id || idx} style={styles.classCard}>
                <View style={styles.timeContainer}>
                  <Text style={styles.timeText}>{item.startTime} - {item.endTime}</Text>
                  <Text style={styles.dayText}>{item.dayOfWeek}</Text>
                </View>
                <View style={styles.detailsContainer}>
                  <Text style={styles.subjectText}>{item.course?.title || item.course?.name || 'Lecture Class'}</Text>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaText}>📍 {item.room || 'TBD'}</Text>
                    <Text style={styles.metaText}>👤 {item.faculty?.user?.firstName || 'Faculty'}</Text>
                  </View>
                </View>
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
  emptyText: {
    ...TYPOGRAPHY.bodySecondary,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.xl,
  },
  classCard: {
    flexDirection: 'row',
    padding: 0,
    overflow: 'hidden',
    marginVertical: SPACING.xs,
  },
  timeContainer: {
    backgroundColor: COLORS.primaryLight,
    padding: SPACING.md,
    justifyContent: 'center',
    alignItems: 'center',
    width: 120,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    textAlign: 'center',
  },
  dayText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  detailsContainer: {
    flex: 1,
    padding: SPACING.md,
  },
  subjectText: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  metaText: {
    ...TYPOGRAPHY.caption,
  },
});
