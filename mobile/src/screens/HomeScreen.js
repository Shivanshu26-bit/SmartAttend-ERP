import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { COLORS, SPACING, TYPOGRAPHY, LAYOUT } from '../theme';
import Card from '../components/Card';
import api from '../services/api';
import { useAuthStore } from '../store/useAuthStore';

export default function HomeScreen({ navigation }) {
  const { user } = useAuthStore();
  const studentId = user?.studentProfile?._id || user?.studentProfile;

  // Fetch student course enrollments
  const { data: enrollments, isLoading: loadingEnrollments } = useQuery({
    queryKey: ['enrollments', studentId],
    queryFn: async () => {
      const res = await api.get(`/enrollments?student=${studentId}`);
      return res.data?.data || res.data || [];
    },
    enabled: !!studentId,
  });

  // Fetch student attendance records to calculate stats
  const { data: attendanceRecords, isLoading: loadingAttendance } = useQuery({
    queryKey: ['attendanceRecords', studentId],
    queryFn: async () => {
      const res = await api.get('/attendance/records');
      return res.data?.data || res.data || [];
    },
    enabled: !!studentId,
  });

  // Fetch student daily timetable
  const { data: timetable, isLoading: loadingTimetable } = useQuery({
    queryKey: ['myTimetable', studentId],
    queryFn: async () => {
      const res = await api.get('/timetables/my-timetable');
      return res.data?.data || res.data || [];
    },
    enabled: !!studentId,
  });

  // Calculate Overall Attendance Percentage
  const calculateAttendancePercentage = () => {
    if (!attendanceRecords || attendanceRecords.length === 0) return '0.0%';
    const presentCount = attendanceRecords.filter(r => r.status === 'PRESENT').length;
    return `${((presentCount / attendanceRecords.length) * 100).toFixed(1)}%`;
  };

  const nextClass = timetable?.[0]?.course?.title || 'No more classes today';

  const features = [
    { name: 'Attendance Stats', route: 'Attendance', color: '#0F62FE', desc: 'View analytics & logs' },
    { name: 'Timetable', route: 'Timetable', color: '#8A3FFC', desc: 'Daily class schedule' },
    { name: 'Face Enrollment', route: 'Face Enrollment', color: '#009688', desc: 'Register face biometrics' },
    { name: 'OD Request', route: 'OD Request', color: '#FF5722', desc: 'Submit on-duty requests' },
    { name: 'Settings', route: 'Settings', color: '#607D8B', desc: 'App configuration' },
  ];

  const isLoading = loadingEnrollments || loadingAttendance || loadingTimetable;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <View>
            <Text style={styles.welcome}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.firstName || 'Student'}</Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.firstName?.[0] || 'S'}</Text>
          </View>
        </View>

        <Card style={styles.todayCard}>
          <Text style={styles.todayTitle}>Today's Status</Text>
          {isLoading ? (
            <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: SPACING.md }} />
          ) : (
            <View style={styles.statusRow}>
              <View style={styles.statusItem}>
                <Text style={styles.statusLabel}>Attendance</Text>
                <Text style={styles.statusValue}>{calculateAttendancePercentage()}</Text>
              </View>
              <View style={[styles.statusItem, styles.statusBorder]}>
                <Text style={styles.statusLabel}>Next Class</Text>
                <Text style={styles.statusValue} numberOfLines={1}>{nextClass}</Text>
              </View>
            </View>
          )}
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => navigation.navigate('ScanTab')}
          >
            <Text style={styles.scanButtonText}>Scan Face & Mark Attendance</Text>
          </TouchableOpacity>
        </Card>

        <Text style={styles.sectionTitle}>Quick Access</Text>
        <View style={styles.grid}>
          {features.map((item) => (
            <TouchableOpacity
              key={item.name}
              style={styles.gridItem}
              activeOpacity={0.7}
              onPress={() => navigation.navigate(item.route)}
            >
              <Card style={styles.gridCard}>
                <View style={[styles.dot, { backgroundColor: item.color }]} />
                <Text style={styles.gridItemTitle}>{item.name}</Text>
                <Text style={styles.gridItemDesc}>{item.desc}</Text>
              </Card>
            </TouchableOpacity>
          ))}
        </View>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  welcome: {
    ...TYPOGRAPHY.bodySecondary,
    color: COLORS.textSecondary,
  },
  userName: {
    ...TYPOGRAPHY.h1,
    fontSize: 24,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 18,
  },
  todayCard: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
  },
  todayTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: SPACING.md,
  },
  statusRow: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
  },
  statusItem: {
    flex: 1,
  },
  statusBorder: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
    paddingLeft: SPACING.md,
  },
  statusLabel: {
    ...TYPOGRAPHY.caption,
    textTransform: 'uppercase',
  },
  statusValue: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    marginTop: 4,
  },
  scanButton: {
    height: LAYOUT.touchTargetHeight,
    backgroundColor: COLORS.primary,
    borderRadius: LAYOUT.borderRadius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanButtonText: {
    ...TYPOGRAPHY.button,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -SPACING.xs,
  },
  gridItem: {
    width: '50%',
    padding: SPACING.xs,
  },
  gridCard: {
    height: 120,
    justifyContent: 'center',
    marginVertical: 0,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: SPACING.sm,
  },
  gridItemTitle: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  gridItemDesc: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
});
