import Reading from '../models/Reading.js';
import Alert from '../models/Alert.js';
import { emitEvent } from './io.js';

// Avoid spamming an identical alert every tick — only create one if the
// most recent alert of that title is more than 10 minutes old.
async function maybeAlert(type, title, message) {
  try {
    const recent = await Alert.findOne({ title }).sort({ createdAt: -1 });
    if (recent && Date.now() - recent.createdAt.getTime() < 10 * 60 * 1000) return null;
    const alert = await Alert.create({ type, title, message });
    emitEvent('alert', alert);
    return alert;
  } catch {
    return null; // non-fatal — DB may be offline
  }
}

// Persists a reading (real or simulated), evaluates alert conditions, and
// broadcasts both over the WebSocket. This is the single place both the
// simulator and the real ESP32 ingest route funnel through, so they behave
// identically from the frontend's point of view.
export async function persistAndBroadcastReading(payload) {
  let doc;
  try {
    doc = await Reading.create(payload);
  } catch (err) {
    // DB not connected — still broadcast in-memory so live clients update,
    // just without persistence/history for this tick.
    doc = { ...payload, createdAt: new Date().toISOString(), _unpersisted: true };
  }

  emitEvent('reading', doc);

  if (payload.tankLevel < 15) {
    await maybeAlert('warning', 'Tank low', 'Water tank level has dropped below 15%.');
  }
  if (payload.rain) {
    await maybeAlert('info', 'Rain detected', 'Irrigation will be delayed until rain clears.');
  }
  if (payload.soilMoisture < 20) {
    await maybeAlert('warning', 'Soil is dry', `Soil moisture is at ${payload.soilMoisture.toFixed(0)}%.`);
  }
  if (payload.systemHealth === 'fault') {
    await maybeAlert('danger', 'System fault', 'The system reported a fault condition.');
  }

  return doc;
}
