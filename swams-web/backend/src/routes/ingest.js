import { Router } from 'express';
import { persistAndBroadcastReading } from '../realtime/broadcast.js';

const router = Router();

// POST /api/readings/ingest
// This is what your real ESP32 posts to instead of the simulator.
// See firmware/esp32_swams/esp32_swams.ino for the matching sketch.
//
// Expected JSON body (all fields optional except the numeric sensor
// values — omit booleans you don't have a sensor for and they default
// sensibly):
// {
//   "soilMoisture": 42.0,   // %
//   "temperature": 29.5,    // °C
//   "humidity": 61.0,       // %
//   "rain": false,
//   "tankLevel": 78.0,      // %
//   "flowRate": 0,          // L/min
//   "pumpOn": false,
//   "valveOpen": false,
//   "wifiConnected": true,
//   "systemHealth": "good", // good | warning | fault
//   "zone": "Terrace Garden"
// }
router.post('/ingest', async (req, res) => {
  const body = req.body || {};

  const required = ['soilMoisture', 'temperature', 'humidity', 'tankLevel'];
  const missing = required.filter((k) => typeof body[k] !== 'number');
  if (missing.length) {
    return res.status(400).json({ error: `Missing/invalid numeric fields: ${missing.join(', ')}` });
  }

  const payload = {
    soilMoisture: body.soilMoisture,
    temperature: body.temperature,
    humidity: body.humidity,
    rain: !!body.rain,
    tankLevel: body.tankLevel,
    flowRate: typeof body.flowRate === 'number' ? body.flowRate : 0,
    pumpOn: !!body.pumpOn,
    valveOpen: !!body.valveOpen,
    wifiConnected: body.wifiConnected !== false,
    systemHealth: ['good', 'warning', 'fault'].includes(body.systemHealth) ? body.systemHealth : 'good',
    zone: body.zone || 'Terrace Garden',
  };

  const doc = await persistAndBroadcastReading(payload);
  res.status(201).json({ ok: true, reading: doc });
});

export default router;
