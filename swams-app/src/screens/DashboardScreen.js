import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import { useAppTheme } from '../context/ThemeContext';
import { fonts, spacing, radius } from '../theme/theme';
import GlassBackground from '../components/GlassBackground';
import GlassCard from '../components/GlassCard';
import WaterGauge from '../components/WaterGauge';
import SensorCard from '../components/SensorCard';
import StatusPill from '../components/StatusPill';
import ConnectionStatus from '../components/ConnectionStatus';
import { subscribe, subscribeConnectionStatus, getAiRecommendation, getZones } from '../data/sensorService';

export default function DashboardScreen() {
  const { theme, toggle } = useAppTheme();
  const [reading, setReading] = useState(null);
  const [connected, setConnected] = useState(false);
  const [zones, setZones] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const unsub = subscribe(setReading);
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = subscribeConnectionStatus(setConnected);
    return unsub;
  }, []);

  useEffect(() => {
    getZones().then(setZones).catch(() => {});
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await getZones().then(setZones).catch(() => {});
    setRefreshing(false);
  };

  if (!reading) return <ConnectionStatus />;

  const currentZone = zones.find((z) => z.name === reading.zone);
  const plant = currentZone?.plant || null;
  const ai = getAiRecommendation(reading, plant);
  const moistureStatus =
    reading.soilMoisture < 15 ? 'Low' : reading.soilMoisture < 35 ? 'Fair' : 'Excellent';

  return (
    <View style={{ flex: 1 }}>
      <GlassBackground />
      <Screen style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.accentGreen} />
          }
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.eyebrow, { color: theme.colors.accentBlueDeep, fontFamily: fonts.bodyBold }]}>
                SMART WATER MANAGEMENT
              </Text>
              <View style={styles.greetingRow}>
                <Text style={[styles.title, { color: theme.colors.textPrimary, fontFamily: fonts.display }]}>
                  Dashboard
                </Text>
                <Ionicons name="sunny-outline" size={22} color={theme.colors.amber} />
              </View>
              <Text style={[styles.sub, { color: theme.colors.textSecondary, fontFamily: fonts.body }]}>
                Terrace Garden · live conditions
              </Text>
            </View>
            <TouchableOpacity onPress={toggle}>
              <GlassCard style={styles.themeToggle}>
                <View style={styles.themeToggleInner}>
                  <Ionicons
                    name={theme.mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                    size={17}
                    color={theme.colors.textPrimary}
                  />
                </View>
              </GlassCard>
            </TouchableOpacity>
          </View>

          {/* Status row */}
          <View style={styles.pillRow}>
            <StatusPill
              label="Online"
              inactiveLabel="Wi-Fi offline"
              active={reading.wifiConnected}
              activeColor={theme.colors.accentGreenDeep}
              pulse
            />
            <StatusPill
              label="System healthy"
              inactiveLabel="System fault"
              active={reading.systemHealth === 'good'}
              activeColor={theme.colors.accentGreenDeep}
            />
            <StatusPill
              label="Live"
              inactiveLabel="Reconnecting…"
              active={connected}
              activeColor={theme.colors.accentBlueDeep}
              pulse
            />
          </View>

          {/* Hero gauges */}
          <GlassCard style={styles.heroCard}>
            <View style={styles.heroInner}>
              <WaterGauge value={reading.soilMoisture} label="Soil Moisture" size={128} />
              <WaterGauge value={reading.tankLevel} label="Tank Level" size={128} />
            </View>
          </GlassCard>

          {/* AI insight banner */}
          <GlassCard style={styles.aiBanner}>
            <View style={styles.aiInner}>
              <Ionicons name="sparkles-outline" size={18} color={theme.colors.accentBlueDeep} style={{ marginRight: 10, marginTop: 1 }} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.aiTitle, { color: theme.colors.accentBlueDeep, fontFamily: fonts.bodyBold }]}>
                  AI Smart Mode
                </Text>
                <Text style={[styles.aiText, { color: theme.colors.textPrimary, fontFamily: fonts.body }]}>
                  {ai.explanation}
                </Text>
              </View>
            </View>
          </GlassCard>

          {/* My Garden */}
          <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary, fontFamily: fonts.bodyBold }]}>
            MY GARDEN
          </Text>
          <GlassCard style={styles.gardenCard}>
            <View style={styles.gardenInner}>
              {plant ? (
                <>
                  <Text style={styles.plantIcon}>{plant.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.plantName, { color: theme.colors.textPrimary, fontFamily: fonts.bodyBold }]}>
                      {plant.name}
                    </Text>
                    <Text style={[styles.plantDesc, { color: theme.colors.textSecondary, fontFamily: fonts.body }]}>
                      {plant.description}
                    </Text>
                    <Text style={[styles.plantRange, { color: theme.colors.accentBlueDeep, fontFamily: fonts.bodyBold }]}>
                      Ideal moisture: {plant.idealMoistureMin}–{plant.idealMoistureMax}% · {plant.waterNeed} water need
                    </Text>
                  </View>
                </>
              ) : (
                <Text style={[styles.noPlantText, { color: theme.colors.textSecondary, fontFamily: fonts.body }]}>
                  No plant assigned to {reading.zone || 'this zone'} yet — AI Smart Mode is using a generic 55%
                  threshold. Assign one on the website's Settings → My Garden page for tailored watering.
                </Text>
              )}
            </View>
          </GlassCard>

          <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary, fontFamily: fonts.bodyBold }]}>
            LIVE SENSORS
          </Text>
          <View style={styles.grid}>
            <SensorCard
              icon="leaf-outline"
              label="Soil Moisture"
              value={reading.soilMoisture.toFixed(0)}
              unit="%"
              statusText={moistureStatus}
              percent={reading.soilMoisture}
              tone="blue"
            />
            <SensorCard
              icon="thermometer-outline"
              label="Temperature"
              value={reading.temperature.toFixed(1)}
              unit="°C"
              statusText="Normal"
              percent={(reading.temperature / 45) * 100}
              tone="amber"
            />
            <SensorCard
              icon="water-outline"
              label="Humidity"
              value={reading.humidity.toFixed(0)}
              unit="%"
              statusText="Excellent"
              percent={reading.humidity}
              tone="green"
            />
            <SensorCard
              icon="speedometer-outline"
              label="Flow Rate"
              value={reading.flowRate.toFixed(1)}
              unit="L/min"
              statusText={reading.pumpOn ? 'Flowing' : 'Idle'}
              percent={(reading.flowRate / 12) * 100}
              tone="blue"
            />
            <SensorCard
              icon="rainy-outline"
              label="Rain"
              value={reading.rain ? 'Detected' : 'Clear'}
              unit=""
              statusText={reading.rain ? 'Delay watering' : 'No rain expected'}
              tone={reading.rain ? 'amber' : 'green'}
            />
            <SensorCard
              icon="water"
              label="Tank Level"
              value={reading.tankLevel.toFixed(0)}
              unit="%"
              statusText={reading.tankLevel < 20 ? 'Low' : 'Good'}
              percent={reading.tankLevel}
              tone={reading.tankLevel < 20 ? 'red' : 'blue'}
            />
          </View>

          {/* Equipment status */}
          <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary, fontFamily: fonts.bodyBold }]}>
            EQUIPMENT
          </Text>
          <GlassCard style={styles.equipRow}>
            <View style={styles.equipInner}>
              <View style={styles.equipItem}>
                <Text style={[styles.equipLabel, { color: theme.colors.textSecondary, fontFamily: fonts.bodyMedium }]}>
                  Pump
                </Text>
                <StatusPill label="Running" inactiveLabel="Idle" active={reading.pumpOn} activeColor={theme.colors.accentBlueDeep} pulse={reading.pumpOn} />
              </View>
              <View style={[styles.divider, { backgroundColor: theme.colors.divider }]} />
              <View style={styles.equipItem}>
                <Text style={[styles.equipLabel, { color: theme.colors.textSecondary, fontFamily: fonts.bodyMedium }]}>
                  Valve
                </Text>
                <StatusPill label="Open" inactiveLabel="Closed" active={reading.valveOpen} activeColor={theme.colors.accentBlueDeep} />
              </View>
            </View>
          </GlassCard>

          {/* Footer stat */}
          <View style={styles.footerStat}>
            <Text style={[styles.footerLabel, { color: theme.colors.textSecondary, fontFamily: fonts.body }]}>
              Last irrigation {reading.lastIrrigation} · Water saved this month
            </Text>
            <Text style={[styles.footerValue, { color: theme.colors.accentGreenDeep, fontFamily: fonts.value }]}>
              {reading.waterSavedMonthLiters} L
            </Text>
          </View>
        </ScrollView>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  eyebrow: { fontSize: 11, letterSpacing: 1.4, marginBottom: 4 },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 28 },
  sub: { fontSize: 13, marginTop: 3 },
  themeToggle: { width: 40, height: 40 },
  themeToggleInner: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  pillRow: { flexDirection: 'row', gap: 8, marginBottom: spacing.lg, flexWrap: 'wrap' },
  heroCard: { marginBottom: spacing.md },
  heroInner: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  aiBanner: { marginBottom: spacing.lg },
  gardenCard: { marginBottom: spacing.lg },
  gardenInner: { flexDirection: 'row', padding: spacing.md, alignItems: 'center', gap: spacing.md },
  plantIcon: { fontSize: 28 },
  plantName: { fontSize: 14.5 },
  plantDesc: { fontSize: 12.5, marginTop: 2 },
  plantRange: { fontSize: 11.5, marginTop: 4 },
  noPlantText: { fontSize: 13, lineHeight: 19, flex: 1 },
  aiInner: { flexDirection: 'row', padding: spacing.md },
  aiTitle: { fontSize: 13, marginBottom: 2 },
  aiText: { fontSize: 13.5, lineHeight: 19 },
  sectionLabel: { fontSize: 11.5, letterSpacing: 1, marginBottom: spacing.sm, marginTop: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  equipRow: { marginBottom: spacing.lg },
  equipInner: { flexDirection: 'row', padding: spacing.md },
  equipItem: { flex: 1, alignItems: 'flex-start', gap: 6 },
  equipLabel: { fontSize: 12.5 },
  divider: { width: 1, marginHorizontal: spacing.md },
  footerStat: { alignItems: 'center', marginTop: spacing.sm },
  footerLabel: { fontSize: 12, marginBottom: 4 },
  footerValue: { fontSize: 22 },
});
