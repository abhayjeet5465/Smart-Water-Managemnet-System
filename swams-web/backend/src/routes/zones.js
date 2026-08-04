import { Router } from 'express';
import Zone from '../models/Zone.js';
import { resolvePlant } from '../services/plantResolver.js';

const router = Router();

async function withPlant(zoneDoc) {
  const zone = zoneDoc.toObject ? zoneDoc.toObject() : zoneDoc;
  return { ...zone, plant: zone.plantId ? await resolvePlant(zone.plantId) : null };
}

// GET /api/zones
router.get('/', async (req, res) => {
  try {
    const zones = await Zone.find().sort({ createdAt: 1 });
    res.json(await Promise.all(zones.map(withPlant)));
  } catch {
    // No DB — return a single default zone so the Garden page still renders.
    res.json([{ _id: 'default', name: 'Terrace Garden', plantId: null, plant: null, _fallback: true }]);
  }
});

// POST /api/zones  { name, plantId? }
router.post('/', async (req, res) => {
  const { name, plantId } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: '"name" is required' });
  }
  if (plantId && !(await resolvePlant(plantId))) {
    return res.status(400).json({ error: `Unknown plantId "${plantId}"` });
  }
  try {
    const zone = await Zone.create({ name: name.trim(), plantId: plantId || null });
    res.status(201).json(await withPlant(zone));
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: `A zone named "${name}" already exists` });
    res.status(500).json({ error: 'Could not create zone — is MongoDB connected?' });
  }
});

// PUT /api/zones/:id  { name?, plantId? }
router.put('/:id', async (req, res) => {
  const { name, plantId } = req.body;
  if (plantId && !(await resolvePlant(plantId))) {
    return res.status(400).json({ error: `Unknown plantId "${plantId}"` });
  }
  try {
    const update = {};
    if (name !== undefined) update.name = name.trim();
    if (plantId !== undefined) update.plantId = plantId || null;
    const zone = await Zone.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!zone) return res.status(404).json({ error: 'Zone not found' });
    res.json(await withPlant(zone));
  } catch {
    res.status(400).json({ error: 'Invalid zone id or update' });
  }
});

// DELETE /api/zones/:id
router.delete('/:id', async (req, res) => {
  try {
    const zone = await Zone.findByIdAndDelete(req.params.id);
    if (!zone) return res.status(404).json({ error: 'Zone not found' });
    res.json({ ok: true });
  } catch {
    res.status(400).json({ error: 'Invalid zone id' });
  }
});

export default router;
