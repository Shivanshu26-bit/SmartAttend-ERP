import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, SafeAreaView, Alert, ActivityIndicator } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { COLORS, SPACING, TYPOGRAPHY, LAYOUT } from '../theme';
import Button from '../components/Button';
import Card from '../components/Card';
import api from '../services/api';
import { useAuthStore } from '../store/useAuthStore';

export default function ODRequestScreen() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [date, setDate] = useState('');

  const studentId = user?.studentProfile?._id || user?.studentProfile;

  // Fetch OD history
  const { data: requests, isLoading } = useQuery({
    queryKey: ['odRequests', studentId],
    queryFn: async () => {
      const res = await api.get(`/od-leaves?student=${studentId}`);
      return res.data?.data || res.data || [];
    },
    enabled: !!studentId,
  });

  // Submit OD Request
  const mutation = useMutation({
    mutationFn: async (payload) => {
      return api.post('/od-leaves', payload);
    },
    onSuccess: () => {
      Alert.alert('Success', 'OD Request submitted successfully! ✅');
      setReason('');
      setDate('');
      queryClient.invalidateQueries(['odRequests', studentId]);
    },
    onError: (error) => {
      const msg = error.response?.data?.message || 'Failed to submit OD request.';
      Alert.alert('Submission Error', msg);
    }
  });

  const handleSubmit = () => {
    if (!reason || !date) {
      Alert.alert('Error', 'Please fill in all the details.');
      return;
    }

    mutation.mutate({
      student: studentId,
      date,
      reason,
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.title}>Submit OD Request</Text>
        <Text style={styles.subtitle}>Apply for On-Duty attendance permissions</Text>

        <Card style={styles.formCard}>
          <Text style={styles.label}>OD Date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            value={date}
            onChangeText={setDate}
            placeholder="2026-06-20"
          />

          <Text style={styles.label}>Reason / Event Name</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={reason}
            onChangeText={setReason}
            placeholder="e.g. SmartAttend University Hackathon Participation"
            multiline
            numberOfLines={4}
          />

          <Button
            title={mutation.isPending ? 'Submitting...' : 'Submit OD Application'}
            onPress={handleSubmit}
            loading={mutation.isPending}
            style={styles.submitBtn}
          />
        </Card>

        <Text style={styles.sectionTitle}>Recent Requests</Text>
        {isLoading ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : !requests || requests.length === 0 ? (
          <Text style={styles.emptyText}>No OD requests submitted yet.</Text>
        ) : (
          requests.map((item, idx) => (
            <Card key={item._id || idx} style={styles.historyCard}>
              <View style={styles.historyRow}>
                <View style={{ flex: 1, marginRight: SPACING.md }}>
                  <Text style={styles.historyTitle}>{item.reason}</Text>
                  <Text style={styles.historyDate}>{item.date?.split('T')[0] || item.date}</Text>
                </View>
                <View style={[styles.badge, item.status === 'APPROVED' ? styles.approvedBadge : styles.pendingBadge]}>
                  <Text style={item.status === 'APPROVED' ? styles.badgeTextApproved : styles.badgeTextPending}>
                    {item.status}
                  </Text>
                </View>
              </View>
            </Card>
          ))
        )}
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
  formCard: {
    padding: SPACING.lg,
  },
  label: {
    ...TYPOGRAPHY.bodySecondary,
    fontWeight: '600',
    marginBottom: SPACING.xs,
    marginTop: SPACING.md,
  },
  input: {
    height: LAYOUT.touchTargetHeight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: LAYOUT.borderRadiusSmall,
    paddingHorizontal: SPACING.md,
    fontSize: 16,
    backgroundColor: COLORS.background,
    marginBottom: SPACING.sm,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: SPACING.sm,
  },
  submitBtn: {
    marginTop: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  emptyText: {
    ...TYPOGRAPHY.bodySecondary,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginVertical: SPACING.md,
  },
  historyCard: {
    padding: SPACING.md,
    marginVertical: SPACING.xs,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyTitle: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  historyDate: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  approvedBadge: {
    backgroundColor: COLORS.primaryLight,
  },
  pendingBadge: {
    backgroundColor: '#FFFBEB',
  },
  badgeTextApproved: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 11,
  },
  badgeTextPending: {
    color: COLORS.warning,
    fontWeight: '700',
    fontSize: 11,
  },
});
