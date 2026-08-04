import mongoose from 'mongoose';

const zoneSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    plantId: { type: String, default: null }, // references plantCatalog id, or null = unassigned
  },
  { timestamps: true }
);

export default mongoose.model('Zone', zoneSchema);
