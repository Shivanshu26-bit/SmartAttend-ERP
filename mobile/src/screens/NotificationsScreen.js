import React from 'react';
import { View, Text, StyleSheet, FlatList, SafeAreaView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';
import Card from '../components/Card';
import api from '../services/api';

export default function NotificationsScreen() {
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get('/notifications');
      return res.data?.data || res.data || [];
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id) => {
      return api.put(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    }
  });

  return (
    <SafeAreaView style={styles.container}>
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContainer}
          ListHeaderComponent={<Text style={styles.headerTitle}>Notifications</Text>}
          ListEmptyComponent={<Text style={styles.emptyText}>No notifications received yet.</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={() => !item.read && markReadMutation.mutate(item._id)}
            >
              <Card style={[styles.card, !item.read && styles.unreadCard]}>
                <View style={styles.cardHeader}>
                  <Text style={[styles.title, !item.read && styles.unreadText]}>{item.title}</Text>
                  <Text style={styles.time}>{item.createdAt?.split('T')[0] || item.time}</Text>
                </View>
                <Text style={styles.desc}>{item.message || item.desc}</Text>
              </Card>
            </TouchableOpacity>
          )}
        />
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
  listContainer: {
    padding: SPACING.md,
  },
  headerTitle: {
    ...TYPOGRAPHY.h1,
    marginBottom: SPACING.md,
  },
  emptyText: {
    ...TYPOGRAPHY.bodySecondary,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.xl,
  },
  card: {
    marginVertical: SPACING.xs,
  },
  unreadCard: {
    borderColor: COLORS.primaryLight,
    borderWidth: 1.5,
    backgroundColor: '#F0F6FF',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  unreadText: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  time: {
    ...TYPOGRAPHY.caption,
  },
  desc: {
    ...TYPOGRAPHY.bodySecondary,
  },
});
