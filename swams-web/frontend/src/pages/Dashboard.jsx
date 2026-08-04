import React, { useEffect, useState } from 'react';
import GlassCard from '../components/GlassCard';
import WaterGauge from '../components/WaterGauge';
import StatCard from '../components/StatCard';
import StatusPill from '../components/StatusPill';
import { useLiveReading } from '../api/useLiveReading';
import { getAiRecommendation } from '../utils/aiRecommendation';
import { api } from '../api/client';

export default function Dashboard() {
  const { reading, connected, error } = useLiveReading();
  const [zones, setZones] = useState([]);

  useEffect(() => {
    api.getZones().then(setZones).catch(() => {});
  }, []);

  const currentZone = zones.find((z) => z.name === reading?.zone);
  const plant = currentZone?.plant || null;
  const ai = getAiRecommendation(reading, plant);

  if (!reading) {
    return (
      <div className="page-wrap">
        <p style={{ color: 'var(--ink-soft)', padding: '40px 0' }}>
          {error ? `Couldn't reach the backend (${error}). Is it running on port 4000?` : 'Loading live data…'}
        </p>
      </div>
    );
  }

  const moistureStatus = reading.soilMoisture < 15 ? 'Low' : reading.soilMoisture < 35 ? 'Fair' : 'Excellent';

  return (
    <div className="page-wrap">
      <div className="page-eyebrow">SMART WATER MANAGEMENT</div>
      <h1 className="page-title">Dashboard</h1>
      <p className="page-sub">{reading.zone || 'Terrace Garden'} · live conditions</p>

      <div style={{ display: 'flex', gap: 8, margin: '18px 0 24px', flexWrap: 'wrap' }}>
        <StatusPill label="Online" inactiveLabel="Wi-Fi offline" active={reading.wifiConnected} pulse />
        <StatusPill
          label="System healthy"
          inactiveLabel="System fault"
          active={reading.systemHealth === 'good'}
        />
        <StatusPill label="Live" inactiveLabel="Reconnecting…" active={connected} activeColor="var(--blue-deep)" pulse />
        {reading._fallback && (
          <StatusPill label="Demo data (DB not connected)" active={false} inactiveLabel="Demo data (DB not connected)" />
        )}
      </div>

      <GlassCard className="card-pad-lg" style={{ display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: 24, marginBottom: 20 }}>
        <WaterGauge value={reading.soilMoisture} label="Soil Moisture" />
        <WaterGauge value={reading.tankLevel} label="Tank Level" />
      </GlassCard>

      {ai && (
        <GlassCard className="card" style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
          <span style={{ fontSize: 18 }}>✨</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--blue-deep)', marginBottom: 2 }}>
              AI Smart Mode
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>{ai.explanation}</div>
          </div>
        </GlassCard>
      )}

      <div className="section-label">My Garden</div>
      <GlassCard className="card" style={{ marginBottom: 8 }}>
        {plant ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 28 }}>{plant.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14.5 }}>{plant.name}</div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 2 }}>{plant.description}</div>
              <div style={{ fontSize: 11.5, color: 'var(--blue-deep)', marginTop: 4, fontWeight: 700 }}>
                Ideal moisture: {plant.idealMoistureMin}–{plant.idealMoistureMax}% · {plant.waterNeed} water need
              </div>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
            No plant assigned to <strong>{reading.zone || 'this zone'}</strong> yet — AI Smart Mode is using a
            generic 55% moisture threshold. Assign one in Settings → My Garden for tailored watering.
          </div>
        )}
      </GlassCard>

      <div className="section-label">Live Sensors</div>
      <div className="stat-grid">
        <StatCard
          icon="🌱"
          label="Soil Moisture"
          value={reading.soilMoisture.toFixed(0)}
          unit="%"
          statusText={moistureStatus}
          percent={reading.soilMoisture}
          tone="blue"
        />
        <StatCard
          icon="🌡️"
          label="Temperature"
          value={reading.temperature.toFixed(1)}
          unit="°C"
          statusText="Normal"
          percent={(reading.temperature / 45) * 100}
          tone="amber"
        />
        <StatCard
          icon="💧"
          label="Humidity"
          value={reading.humidity.toFixed(0)}
          unit="%"
          statusText="Excellent"
          percent={reading.humidity}
          tone="green"
        />
        <StatCard
          icon="🌊"
          label="Flow Rate"
          value={reading.flowRate.toFixed(1)}
          unit="L/min"
          statusText={reading.pumpOn ? 'Flowing' : 'Idle'}
          percent={(reading.flowRate / 12) * 100}
          tone="blue"
        />
        <StatCard
          icon="🌧️"
          label="Rain"
          value={reading.rain ? 'Detected' : 'Clear'}
          unit=""
          statusText={reading.rain ? 'Delay watering' : 'No rain expected'}
          tone={reading.rain ? 'amber' : 'green'}
        />
        <StatCard
          icon="🛢️"
          label="Tank Level"
          value={reading.tankLevel.toFixed(0)}
          unit="%"
          statusText={reading.tankLevel < 20 ? 'Low' : 'Good'}
          percent={reading.tankLevel}
          tone={reading.tankLevel < 20 ? 'red' : 'blue'}
        />
      </div>

      <div className="section-label">Equipment</div>
      <GlassCard className="card" style={{ display: 'flex' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginBottom: 6, fontWeight: 600 }}>Pump</div>
          <StatusPill label="Running" inactiveLabel="Idle" active={reading.pumpOn} activeColor="var(--blue-deep)" pulse={reading.pumpOn} />
        </div>
        <div className="divider-v" />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginBottom: 6, fontWeight: 600 }}>Valve</div>
          <StatusPill label="Open" inactiveLabel="Closed" active={reading.valveOpen} activeColor="var(--blue-deep)" />
        </div>
      </GlassCard>
    </div>
  );
}
