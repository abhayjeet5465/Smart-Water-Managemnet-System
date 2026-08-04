import React, { useState } from 'react';
import GlassCard from '../components/GlassCard';
import { useLiveReading } from '../api/useLiveReading';
import { api } from '../api/client';

const MODES = [
  { key: 'manual', label: 'Manual', icon: '✋' },
  { key: 'automatic', label: 'Automatic', icon: '⏱️' },
  { key: 'ai', label: 'AI Smart', icon: '✨' },
];

export default function Control() {
  const { reading } = useLiveReading(3000);
  const [mode, setMode] = useState('manual');
  const [busy, setBusy] = useState(false);

  if (!reading) {
    return (
      <div className="page-wrap">
        <p style={{ color: 'var(--ink-soft)', padding: '40px 0' }}>Loading…</p>
      </div>
    );
  }

  const isManual = mode === 'manual';

  const confirmAction = async (message, action) => {
    if (!window.confirm(message)) return;
    setBusy(true);
    try {
      await action();
    } catch (err) {
      alert(`Action failed: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-wrap">
      <div className="page-eyebrow">IRRIGATION</div>
      <h1 className="page-title" style={{ marginBottom: 20 }}>
        Pump Control
      </h1>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {MODES.map((m) => (
          <button
            key={m.key}
            className={`chip${mode === m.key ? ' active' : ''}`}
            onClick={() => setMode(m.key)}
          >
            <span>{m.icon}</span> {m.label}
          </button>
        ))}
      </div>

      {!isManual && (
        <GlassCard className="card" style={{ marginBottom: 16, fontSize: 13, lineHeight: 1.5 }}>
          ℹ️{' '}
          {mode === 'automatic'
            ? 'Automatic mode is active. Manual controls are disabled until you switch back.'
            : 'AI Smart Mode is deciding irrigation for you based on live conditions.'}
        </GlassCard>
      )}

      <GlassCard className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'rgba(31,122,176,0.12)',
            border: '1px solid rgba(31,122,176,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 20,
          }}
        >
          💧
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Water Pump</div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
            {reading.pumpOn ? 'Currently running' : 'Currently idle'}
          </div>
        </div>
        <ToggleSwitch
          checked={reading.pumpOn}
          disabled={!isManual || busy}
          onChange={(val) =>
            confirmAction(
              val ? 'Start the pump now?' : 'Stop the pump now?',
              () => api.setPump(val)
            )
          }
        />
      </GlassCard>

      <GlassCard className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'rgba(31,138,95,0.12)',
            border: '1px solid rgba(31,138,95,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 20,
          }}
        >
          🔧
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Solenoid Valve</div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
            {reading.valveOpen ? 'Currently open' : 'Currently closed'}
          </div>
        </div>
        <ToggleSwitch
          checked={reading.valveOpen}
          disabled={!isManual || busy}
          onChange={(val) =>
            confirmAction('Change water flow to the connected zone?', () => api.setValve(val))
          }
        />
      </GlassCard>

      <button
        className="btn btn-primary"
        style={{ width: '100%', marginBottom: 12 }}
        disabled={!isManual || busy}
        onClick={() =>
          confirmAction('Start manual watering? The pump will run for 5 minutes.', () => api.setPump(true))
        }
      >
        ▶ Water Now — 5 min
      </button>

      <button
        className="btn btn-outline-danger"
        style={{ width: '100%' }}
        disabled={busy}
        onClick={() =>
          confirmAction('Emergency stop? This immediately halts the pump and closes the valve.', () =>
            api.emergencyStop()
          )
        }
      >
        ⏹ Emergency Stop
      </button>
    </div>
  );
}

function ToggleSwitch({ checked, disabled, onChange }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      style={{
        width: 46,
        height: 27,
        borderRadius: 999,
        border: 'none',
        padding: 3,
        background: checked ? 'var(--green)' : 'var(--track-bg)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        display: 'flex',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        transition: 'background 0.2s ease',
      }}
    >
      <span
        style={{
          width: 21,
          height: 21,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
          transition: 'transform 0.2s ease',
        }}
      />
    </button>
  );
}
