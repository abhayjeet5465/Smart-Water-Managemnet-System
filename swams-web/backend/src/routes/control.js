import { Router } from 'express';
import Alert from '../models/Alert.js';
import { setPumpState, setValveState, emergencyStopState, getState } from '../simulator/sensorSimulator.js';
import { emitEvent } from '../realtime/io.js';

const router = Router();

async function logAlert(type, title, message) {
  try {
    const alert = await Alert.create({ type, title, message });
    emitEvent('alert', alert);
  } catch {
    // non-fatal — control still succeeds even if logging fails
  }
}

// POST /api/control/pump  { on: boolean }
router.post('/pump', async (req, res) => {
  const { on } = req.body;
  if (typeof on !== 'boolean') return res.status(400).json({ error: '"on" must be a boolean' });

  setPumpState(on);
  await logAlert('success', on ? 'Watering started' : 'Watering completed', on ? 'Pump switched on.' : 'Pump switched off.');
  res.json({ ok: true, state: getState() });
});

// POST /api/control/valve  { open: boolean }
router.post('/valve', async (req, res) => {
  const { open } = req.body;
  if (typeof open !== 'boolean') return res.status(400).json({ error: '"open" must be a boolean' });

  setValveState(open);
  res.json({ ok: true, state: getState() });
});

// POST /api/control/emergency-stop
router.post('/emergency-stop', async (req, res) => {
  emergencyStopState();
  await logAlert('danger', 'Emergency stop', 'Pump and valve were stopped manually.');
  res.json({ ok: true, state: getState() });
});

export default router;
