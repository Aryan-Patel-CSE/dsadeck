import { UserProgress } from '../../models/UserProgress.model.js';
import { DailyActivity } from '../../models/DailyActivity.model.js';
import { getCachedQuestionMetaMap } from '../../utils/catalogCache.js';

const formatDateUTC = (date) => date.toISOString().slice(0, 10);

const getActivityLevel = (count) => {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  if (count <= 7) return 3;
  return 4;
};

const addDaysUTC = (date, days) => {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
};

export const getHeatmap = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const startUTC = addDaysUTC(todayUTC, -364);

    const startDateStr = formatDateUTC(startUTC);
    const endDateStr = formatDateUTC(todayUTC);

    const records = await DailyActivity.find({
      userId,
      date: { $gte: startDateStr, $lte: endDateStr },
    })
      .select('date count')
      .lean();

    const countByDate = new Map(records.map((r) => [r.date, r.count]));
    const heatmap = [];

    for (let i = 0; i < 365; i += 1) {
      const dateStr = formatDateUTC(addDaysUTC(startUTC, i));
      const count = countByDate.get(dateStr) || 0;
      heatmap.push({
        date: dateStr,
        count,
        level: getActivityLevel(count),
      });
    }

    return res.status(200).json({
      success: true,
      data: { heatmap },
    });
  } catch (error) {
    return next(error);
  }
};

export const getSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [solvedProgress, activities, metaMap] = await Promise.all([
      UserProgress.find({ userId, status: 'SOLVED' })
        .select('questionId')
        .lean(),
      DailyActivity.find({ userId, count: { $gt: 0 } })
        .select('date')
        .sort({ date: 1 })
        .lean(),
      getCachedQuestionMetaMap(),
    ]);

    const difficultyBreakdown = {
      EASY: 0,
      MEDIUM: 0,
      HARD: 0,
    };

    for (const item of solvedProgress) {
      const diff = metaMap.get(item.questionId?.toString())?.difficulty;
      if (diff && diff in difficultyBreakdown) {
        difficultyBreakdown[diff] += 1;
      }
    }

    const totalSolved = solvedProgress.length;

    const activeDates = new Set(activities.map((a) => a.date));
    let longestStreak = 0;
    let runningStreak = 0;
    let prevDateObj = null;

    for (const entry of activities) {
      const [y, m, d] = entry.date.split('-').map(Number);
      const currDateObj = new Date(Date.UTC(y, m - 1, d));

      if (prevDateObj) {
        const diffDays = Math.round((currDateObj - prevDateObj) / 86400000);
        if (diffDays === 1) {
          runningStreak += 1;
        } else {
          runningStreak = 1;
        }
      } else {
        runningStreak = 1;
      }

      if (runningStreak > longestStreak) {
        longestStreak = runningStreak;
      }
      prevDateObj = currDateObj;
    }

    const today = new Date();
    const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const todayStr = formatDateUTC(todayUTC);
    const yesterdayStr = formatDateUTC(addDaysUTC(todayUTC, -1));

    let currentStreak = 0;
    let cursor = activeDates.has(todayStr)
      ? todayUTC
      : activeDates.has(yesterdayStr)
      ? addDaysUTC(todayUTC, -1)
      : null;

    while (cursor && activeDates.has(formatDateUTC(cursor))) {
      currentStreak += 1;
      cursor = addDaysUTC(cursor, -1);
    }

    return res.status(200).json({
      success: true,
      data: {
        totalSolved,
        difficultyBreakdown,
        currentStreak,
        longestStreak,
      },
    });
  } catch (error) {
    return next(error);
  }
};
