import mongoose from 'mongoose';

const habitLogSchema = new mongoose.Schema({
  date: { type: String, required: true },   // "YYYY-MM-DD"
  habits: {
    type: Map,
    of: Boolean,
    default: {},
  },
});

habitLogSchema.index({ date: 1 }, { unique: true });

const StreakSchema = new mongoose.Schema({
  habitId: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  lastDate: { type: String, default: '' },
});

export const HabitLog = mongoose.model('HabitLog', habitLogSchema);
export const Streak = mongoose.model('Streak', StreakSchema);
