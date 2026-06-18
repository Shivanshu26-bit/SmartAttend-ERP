import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, Switch } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme';
import Card from '../components/Card';

export default function SettingsScreen() {
  const [pushEnabled, setPushEnabled] = React.useState(true);
  const [gpsEnabled, setGpsEnabled] = React.useState(true);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Configure preferences & permissions</Text>

        <Card style={styles.card}>
          <View style={styles.settingRow}>
            <View>
              <Text style={styles.settingTitle}>Push Notifications</Text>
              <Text style={styles.settingDesc}>Get alerts when attendance is verified</Text>
            </View>
            <Switch
              value={pushEnabled}
              onValueChange={setPushEnabled}
              trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
              thumbColor={pushEnabled ? COLORS.primary : COLORS.textMuted}
            />
          </View>

          <View style={[styles.settingRow, styles.border]}>
            <View>
              <Text style={styles.settingTitle}>GPS Auto-verification</Text>
              <Text style={styles.settingDesc}>Request location to verify proximity</Text>
            </View>
            <Switch
              value={gpsEnabled}
              onValueChange={setGpsEnabled}
              trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
              thumbColor={gpsEnabled ? COLORS.primary : COLORS.textMuted}
            />
          </View>
        </Card>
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
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  border: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
    marginTop: SPACING.sm,
  },
  settingTitle: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  settingDesc: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
});
