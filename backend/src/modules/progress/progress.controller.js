import mongoose from 'mongoose';
import { Question } from '../../models/Question.model.js';
import { UserProgress } from '../../models/UserProgress.model.js';
import { DailyActivity } from '../../models/DailyActivity.model.js';
import { getCachedQuestionMetaMap } from '../../utils/catalogCache.js';

const formatDateUTC = (date) => date.toISOString().slice(0, 10);

export const updateProgress = async (req, res, next) => {
  try {
    const { questionId } = req.params;
    const { status, notes } = req.body;

    if (!mongoose.Types.ObjectId.isValid(questionId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid questionId.',
      });
    }

    const userId = req.user.id;

    // Fetch cached question metadata and existing progress in parallel
    const [metaMap, existing] = await Promise.all([
      getCachedQuestionMetaMap(),
      UserProgress.findOne({ userId, questionId })
        .select('status notes solvedAt sheetId')
        .lean(),
    ]);

    let sheetId = metaMap.get(questionId)?.sheetId;
    if (!sheetId) {
      const question = await Question.findById(questionId).select('sheetId').lean();
      if (!question) {
        return res.status(404).json({
          success: false,
          message: 'Question not found.',
        });
      }
      sheetId = question.sheetId;
    }

    const prevStatus = existing?.status || 'UNSOLVED';
    const prevSolvedAt = existing?.solvedAt || null;

    const todayStr = formatDateUTC(new Date());
    const nextStatus = status !== undefined ? status : prevStatus;
    const nextNotes = notes !== undefined ? notes : existing?.notes || '';

    let nextSolvedAt = prevSolvedAt;
    if (status !== undefined) {
      if (status === 'SOLVED' && prevStatus !== 'SOLVED') {
        nextSolvedAt = new Date();
      } else if (status === 'UNSOLVED' && prevStatus === 'SOLVED') {
        nextSolvedAt = null;
      }
    }

    const updateProgressPromise = UserProgress.findOneAndUpdate(
      { userId, questionId },
      {
        $set: {
          sheetId,
          status: nextStatus,
          notes: nextNotes,
          solvedAt: nextSolvedAt,
        },
      },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
    ).lean();

    // Run DailyActivity sync concurrently with UserProgress write
    let activityPromise = Promise.resolve();
    if (status !== undefined && prevStatus !== status) {
      if (status === 'SOLVED') {
        activityPromise = DailyActivity.findOneAndUpdate(
          { userId, date: todayStr },
          { $inc: { count: 1 } },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );
      } else if (
        prevStatus === 'SOLVED' &&
        status === 'UNSOLVED' &&
        prevSolvedAt &&
        formatDateUTC(new Date(prevSolvedAt)) === todayStr
      ) {
        activityPromise = DailyActivity.updateOne(
          { userId, date: todayStr, count: { $gt: 0 } },
          { $inc: { count: -1 } }
        );
      }
    }

    const [updatedProgress] = await Promise.all([updateProgressPromise, activityPromise]);

    return res.status(200).json({
      success: true,
      message: 'Progress updated successfully.',
      data: {
        progress: {
          id: updatedProgress._id.toString(),
          questionId: updatedProgress.questionId.toString(),
          sheetId: updatedProgress.sheetId.toString(),
          status: updatedProgress.status,
          notes: updatedProgress.notes,
          solvedAt: updatedProgress.solvedAt,
          updatedAt: updatedProgress.updatedAt,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};
