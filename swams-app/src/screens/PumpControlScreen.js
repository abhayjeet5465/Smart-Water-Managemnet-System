import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Screen from '../components/Screen';
import { useAppTheme } from '../context/ThemeContext';
import { fonts, spacing, radius } from '../theme/theme';
import GlassBackground from '../components/GlassBackground';
import GlassCard from '../components/GlassCard';
import ConnectionStatus from '../components/ConnectionStatus';
import { subscribe, setPump, setValve, emergencyStop } from '../data/sensorService';

const MODES = [
  { key: 'manual', label: 'Manual', icon: 'hand-left-outline' },
  { key: 'automatic', label: 'Automatic', icon: 'timer-outline' },
  { key: 'ai', label: 'AI Smart', icon: 'sparkles-outline' },
];

export default function PumpControlScreen() {
  const { theme } = useAppTheme();
  const [reading, setReading] = useState(null);
  const [mode, setMode] = useState('manual');

  useEffect(() => {
    const unsub = subscribe(setReading);
    return unsub;
  }, []);

  if (!reading) return <ConnectionStatus />;

  const confirmAction = (title, message, onConfirm) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        style: 'destructive',
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          onConfirm();
        },
      },
    ]);
  };

  const isManual = mode === 'manual';

  return (
    <View style={{ flex: 1 }}>
      <GlassBackground />
      <Screen style={styles.safe}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Text style={[styles.eyebrow, { color: theme.colors.accentBlueDeep, fontFamily: fonts.bodyBold }]}>
            IRRIGATION
          </Text>
          <Text style={[styles.title, { color: theme.colors.textPrimary, fontFamily: fonts.display }]}>
            Pump Control
          </Text>

          {/* Mode selector */}
          <View style={styles.modeRow}>
            {MODES.map((m) => {
              const active = mode === m.key;
              return (
                <TouchableOpacity key={m.key} onPress={() => setMode(m.key)} activeOpacity={0.85}>
                  <View
                    style={[
                      styles.modeChip,
                      {
                        backgroundColor: active ? theme.colors.accentGreen : theme.colors.surfaceGlass,
                        borderColor: active ? theme.colors.accentGreen : theme.colors.glassBorder,
                      },
                    ]}
                  >
                    <Ionicons name={m.icon} size={16} color={active ? '#fff' : theme.colors.textSecondary} />
                    <Text
                      style={[
                        styles.modeChipText,
                        { color: active ? '#fff' : theme.colors.textSecondary, fontFamily: fonts.bodyBold },
                      ]}
                    >
                      {m.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {!isManual && (
            <GlassCard style={styles.noticeBox}>
              <View style={styles.noticeInner}>
                <Ionicons name="information-circle-outline" size={16} color={theme.colors.accentBlueDeep} />
                <Text style={[styles.noticeText, { color: theme.colors.textPrimary, fontFamily: fonts.body }]}>
                  {mode === 'automatic'
                    ? 'Automatic mode is active. Manual controls are disabled until you switch back.'
                    : 'AI Smart Mode is deciding irrigation for you based on live conditions.'}
                </Text>
              </View>
            </GlassCard>
          )}

          {/* Pump toggle card */}
          <GlassCard style={styles.card}>
            <View style={styles.cardRow}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(31,122,176,0.12)', borderColor: 'rgba(31,122,176,0.30)' }]}>
                <Ionicons name="water" size={20} color={theme.colors.accentBlueDeep} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.colors.textPrimary, fontFamily: fonts.bodyBold }]}>
                  Water Pump
                </Text>
                <Text style={[styles.cardSub, { color: theme.colors.textSecondary, fontFamily: fonts.body }]}>
                  {reading.pumpOn ? 'Currently running' : 'Currently idle'}
                </Text>
              </View>
              <Switch
                value={reading.pumpOn}
                disabled={!isManual}
                onValueChange={(val) =>
                  confirmAction(
                    val ? 'Start pump?' : 'Stop pump?',
                    val ? 'This will begin watering immediately.' : 'This will stop watering now.',
                    () => setPump(val)
                  )
                }
                trackColor={{ false: theme.colors.trackBg, true: theme.colors.accentBlue }}
                thumbColor="#fff"
              />
            </View>
          </GlassCard>

          {/* Valve toggle card */}
          <GlassCard style={styles.card}>
            <View style={styles.cardRow}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(31,138,95,0.12)', borderColor: 'rgba(31,138,95,0.30)' }]}>
                <Ionicons name="git-commit-outline" size={20} color={theme.colors.accentGreenDeep} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.colors.textPrimary, fontFamily: fonts.bodyBold }]}>
                  Solenoid Valve
                </Text>
                <Text style={[styles.cardSub, { color: theme.colors.textSecondary, fontFamily: fonts.body }]}>
                  {reading.valveOpen ? 'Currently open' : 'Currently closed'}
                </Text>
              </View>
              <Switch
                value={reading.valveOpen}
                disabled={!isManual}
                onValueChange={(val) =>
                  confirmAction(
                    val ? 'Open valve?' : 'Close valve?',
                    'This changes water flow to the connected zone.',
                    () => setValve(val)
                  )
                }
                trackColor={{ false: theme.colors.trackBg, true: theme.colors.accentGreen }}
                thumbColor="#fff"
              />
            </View>
          </GlassCard>

          {/* Manual watering button */}
          <TouchableOpacity
            disabled={!isManual}
            activeOpacity={0.85}
            onPress={() =>
              confirmAction('Start manual watering?', 'The pump will run for 5 minutes.', () => setPump(true))
            }
            style={[
              styles.primaryButton,
              { backgroundColor: theme.colors.accentGreen, opacity: isManual ? 1 : 0.5 },
            ]}
          >
            <Ionicons name="play-circle-outline" size={20} color="#fff" />
            <Text style={[styles.primaryButtonText, { fontFamily: fonts.bodyBold }]}>Water Now — 5 min</Text>
          </TouchableOpacity>

          {/* Emergency stop */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              confirmAction('Emergency stop?', 'This immediately halts the pump and closes the valve.', emergencyStop)
            }
          >
            <GlassCard style={styles.dangerButtonWrap}>
              <View style={[styles.dangerButton, { borderColor: theme.colors.red }]}>
                <Ionicons name="stop-circle-outline" size={20} color={theme.colors.red} />
                <Text style={[styles.dangerButtonText, { color: theme.colors.red, fontFamily: fonts.bodyBold }]}>
                  Emergency Stop
                </Text>
              </View>
            </GlassCard>
          </TouchableOpacity>
        </ScrollView>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  eyebrow: { fontSize: 11, letterSpacing: 1.4, marginBottom: 4 },
  title: { fontSize: 28, marginBottom: spacing.lg },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: spacing.md },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  modeChipText: { fontSize: 13 },
  noticeBox: { marginBottom: spacing.md },
  noticeInner: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', padding: spacing.sm + 4 },
  noticeText: { fontSize: 12.5, flex: 1, lineHeight: 18 },
  card: { marginBottom: spacing.md },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: { fontSize: 15 },
  cardSub: { fontSize: 12.5, marginTop: 2 },
  primaryButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderRadius: radius.md,
    paddingVertical: 15,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  primaryButtonText: { color: '#fff', fontSize: 15 },
  dangerButtonWrap: {},
  dangerButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 15,
    borderWidth: 1.5,
    borderRadius: radius.lg,
  },
  dangerButtonText: { fontSize: 15 },
});
