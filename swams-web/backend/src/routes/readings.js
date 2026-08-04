import { Router } from 'express';
import Reading from '../models/Reading.js';
import { getState } from '../simulator/sensorSimulator.js';

const router = Router();

// GET /api/readings/latest
router.get('/latest', async (req, res) => {
  try {
    const doc = await Reading.findOne().sort({ createdAt: -1 }).lean();
    if (doc) return res.json(doc);
    // DB not connected yet / empty — fall back to in-memory simulator state
    // so the frontend still has something to render.
    return res.json({ ...getState(), createdAt: new Date().toISOString(), _fallback: true });
  } catch (err) {
    res.json({ ...getState(), createdAt: new Date().toISOString(), _fallback: true });
  }
});

// GET /api/readings/history?range=day|week|month
router.get('/history', async (req, res) => {
  const range = req.query.range || 'day';
  const since = new Date();
  if (range === 'day') since.setHours(since.getHours() - 24);
  else if (range === 'week') since.setDate(since.getDate() - 7);
  else if (range === 'month') since.setDate(since.getDate() - 30);
  else since.setHours(since.getHours() - 24);

  try {
    const docs = await Reading.find({ createdAt: { $gte: since } })
      .sort({ createdAt: 1 })
      .select('soilMoisture temperature humidity flowRate tankLevel pumpOn createdAt')
      .lean();
    res.json(docs);
  } catch (err) {
    res.status(200).json([]); // empty history is a valid, renderable state
  }
});

export default router;
