import express from 'express';
import { HabitLog, Streak } from '../models/HabitLog.js';

const router = express.Router();

// GET /api/habits/today?date=YYYY-MM-DD
router.get('/today', async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: 'date query param required' });

    const log = await HabitLog.findOne({ date });
    const streaks = await Streak.find({});

    const streakMap = {};
    streaks.forEach((s) => {
      streakMap[s.habitId] = { count: s.count, lastDate: s.lastDate };
    });

    res.json({
      habits: log ? Object.fromEntries(log.habits) : {},
      streaks: streakMap,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/habits/toggle
// body: { date, habitId }
router.post('/toggle', async (req, res) => {
  try {
    const { date, habitId } = req.body;
    if (!date || !habitId) return res.status(400).json({ error: 'date and habitId required' });

    let log = await HabitLog.findOne({ date });
    if (!log) log = new HabitLog({ date, habits: {} });

    const current = log.habits.get(habitId) || false;
    const newValue = !current;
    log.habits.set(habitId, newValue);
    await log.save();

    // Update streak
    let streak = await Streak.findOne({ habitId });
    if (!streak) streak = new Streak({ habitId, count: 0, lastDate: '' });

    if (newValue) {
      const yesterday = new Date(new Date(date).getTime() - 86400000)
        .toISOString()
        .slice(0, 10);

      if (streak.lastDate === yesterday) {
        streak.count += 1;
      } else if (streak.lastDate === date) {
        // already counted today — no change
      } else {
        streak.count = 1;
      }
      streak.lastDate = date;
    } else {
      // unchecking: if it was today, undo the count
      if (streak.lastDate === date) {
        streak.count = Math.max(0, streak.count - 1);
        // roll back lastDate to yesterday if we can
        const yesterday = new Date(new Date(date).getTime() - 86400000)
          .toISOString()
          .slice(0, 10);
        streak.lastDate = yesterday;
      }
    }
    await streak.save();

    res.json({
      habits: Object.fromEntries(log.habits),
      streak: { count: streak.count, lastDate: streak.lastDate },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/habits/reset?date=YYYY-MM-DD
router.delete('/reset', async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: 'date required' });
    await HabitLog.deleteOne({ date });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/habits/history?days=30
router.get('/history', async (req, res) => {
  try {
    const days = parseInt(req.query.days || '30', 10);
    const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    const logs = await HabitLog.find({ date: { $gte: since } }).sort({ date: 1 });
    res.json(logs.map((l) => ({ date: l.date, habits: Object.fromEntries(l.habits) })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
