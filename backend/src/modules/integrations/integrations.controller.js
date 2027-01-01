import { User } from '../../models/User.model.js';
import { Question } from '../../models/Question.model.js';
import { UserProgress } from '../../models/UserProgress.model.js';
import { DailyActivity } from '../../models/DailyActivity.model.js';
import { extractLeetCodeSlug } from '../../utils/leetcode.js';
import { sanitizeUser } from '../auth/auth.controller.js';
import { LeetCodeError, fetchLeetCodeData } from './leetcode.service.js';

const SYNC_COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes
const formatDateUTC = (date) => date.toISOString().slice(0, 10);

const ensureLeetCodeSlugs = async () => {
  const missing = await Question.find({
    leetcodeSlug: null,
    platformUrl: /leetcode\.com\/problems\//i,
  })
    .select('_id platformUrl')
    .lean();

  if (missing.length === 0) return;

  const ops = missing
    .map((q) => {
      const slug = extractLeetCodeSlug(q.platformUrl);
      if (!slug) return null;
      return {
        updateOne: {
          filter: { _id: q._id },
          update: { $set: { leetcodeSlug: slug } },
        },
      };
    })
    .filter(Boolean);

  if (ops.length > 0) {
    await Question.bulkWrite(ops, { ordered: false });
  }
};

const applyRecentSubmissionsToUser = async (user, lcData) => {
  await ensureLeetCodeSlugs();

  const slugs = lcData.recentAccepted.map((s) => s.titleSlug);
  const timestampBySlug = new Map(
    lcData.recentAccepted.map((s) => [s.titleSlug, new Date(s.timestampMs)])
  );

  let matchedQuestions = [];
  if (slugs.length > 0) {
    matchedQuestions = await Question.find({
      leetcodeSlug: { $in: slugs },
    })
      .select('_id sheetId leetcodeSlug')
      .lean();
  }

  let newlyMarkedSolved = 0;
  let alreadySolved = 0;
  const activityIncrements = new Map();

  if (matchedQuestions.length > 0) {
    const questionIds = matchedQuestions.map((q) => q._id);
    const existingRows = await UserProgress.find({
      userId: user._id,
      questionId: { $in: questionIds },
    })
      .select('questionId status')
      .lean();

    const existingStatusMap = new Map(
      existingRows.map((row) => [row.questionId.toString(), row.status])
    );

    const progressOps = [];

    for (const q of matchedQuestions) {
      const qIdStr = q._id.toString();
      if (existingStatusMap.get(qIdStr) === 'SOLVED') {
        alreadySolved += 1;
        continue;
      }

      const solvedAt = timestampBySlug.get(q.leetcodeSlug) || new Date();
      newlyMarkedSolved += 1;

      const dateKey = formatDateUTC(solvedAt);
      activityIncrements.set(dateKey, (activityIncrements.get(dateKey) || 0) + 1);

      progressOps.push({
        updateOne: {
          filter: { userId: user._id, questionId: q._id },
          update: {
            $set: {
              sheetId: q.sheetId,
              status: 'SOLVED',
              solvedAt,
            },
            $setOnInsert: {
              notes: '',
            },
          },
          upsert: true,
        },
      });
    }

    if (progressOps.length > 0) {
      await UserProgress.bulkWrite(progressOps, { ordered: false });
    }

    if (activityIncrements.size > 0) {
      const activityOps = Array.from(activityIncrements.entries()).map(([date, inc]) => ({
        updateOne: {
          filter: { userId: user._id, date },
          update: { $inc: { count: inc } },
          upsert: true,
        },
      }));
      await DailyActivity.bulkWrite(activityOps, { ordered: false });
    }
  }

  const syncedAt = new Date();
  user.leetcodeUsername = lcData.username;
  user.leetcodeStats = lcData.stats;
  user.leetcodeLastSyncedAt = syncedAt;
  await user.save();

  return {
    syncedAt,
    checkedSubmissions: lcData.recentAccepted.length,
    matchedQuestions: matchedQuestions.length,
    newlyMarkedSolved,
    alreadySolved,
    stats: lcData.stats,
  };
};

const fetchLeetCodeOrRespond = async (username, res) => {
  try {
    return await fetchLeetCodeData(username, 20);
  } catch (error) {
    if (error instanceof LeetCodeError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return null;
    }
    throw error;
  }
};

export const linkLeetCode = async (req, res, next) => {
  try {
    const { username } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (user.leetcodeLastSyncedAt) {
      const elapsed = Date.now() - new Date(user.leetcodeLastSyncedAt).getTime();
      if (elapsed < SYNC_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((SYNC_COOLDOWN_MS - elapsed) / 1000);
        return res.status(429).json({
          success: false,
          message: `Synced recently. Please wait ${waitSeconds}s before connecting again.`,
        });
      }
    }

    const lcData = await fetchLeetCodeOrRespond(username, res);
    if (!lcData) return undefined;

    const sync = await applyRecentSubmissionsToUser(user, lcData);

    return res.status(200).json({
      success: true,
      message:
        sync.newlyMarkedSolved > 0
          ? `Connected "${lcData.username}" and marked ${sync.newlyMarkedSolved} question${sync.newlyMarkedSolved === 1 ? '' : 's'} as solved.`
          : `Connected "${lcData.username}" successfully.`,
      data: {
        user: sanitizeUser(user),
        sync,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const unlinkLeetCode = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        $set: {
          leetcodeUsername: null,
          leetcodeLastSyncedAt: null,
          leetcodeStats: { easy: 0, medium: 0, hard: 0, total: 0 },
        },
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'LeetCode account disconnected.',
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const syncLeetCode = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (!user.leetcodeUsername) {
      return res.status(400).json({
        success: false,
        message: 'Connect your LeetCode username before syncing.',
      });
    }

    if (user.leetcodeLastSyncedAt) {
      const elapsed = Date.now() - new Date(user.leetcodeLastSyncedAt).getTime();
      if (elapsed < SYNC_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((SYNC_COOLDOWN_MS - elapsed) / 1000);
        return res.status(429).json({
          success: false,
          message: `Synced recently. Please wait ${waitSeconds}s before syncing again.`,
        });
      }
    }

    const lcData = await fetchLeetCodeOrRespond(user.leetcodeUsername, res);
    if (!lcData) return undefined;

    const sync = await applyRecentSubmissionsToUser(user, lcData);

    return res.status(200).json({
      success: true,
      message:
        sync.newlyMarkedSolved > 0
          ? `Synced ${sync.newlyMarkedSolved} newly solved question${sync.newlyMarkedSolved === 1 ? '' : 's'} from LeetCode.`
          : 'Already up to date with your latest 20 accepted LeetCode submissions.',
      data: {
        user: sanitizeUser(user),
        sync,
      },
    });
  } catch (error) {
    return next(error);
  }
};
