import mongoose from 'mongoose';
import { UserProgress } from '../../models/UserProgress.model.js';
import { getCachedSheets, getCachedSheetWithQuestions } from '../../utils/catalogCache.js';

export const listSheets = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const [sheets, solvedCounts] = await Promise.all([
      getCachedSheets(),
      UserProgress.aggregate([
        { $match: { userId, status: 'SOLVED' } },
        { $group: { _id: '$sheetId', solvedCount: { $sum: 1 } } },
      ]),
    ]);

    const solvedMap = new Map(
      solvedCounts.map((entry) => [entry._id.toString(), entry.solvedCount])
    );

    const data = sheets.map((sheet) => ({
      id: sheet._id.toString(),
      title: sheet.title,
      slug: sheet.slug,
      description: sheet.description,
      totalQuestions: sheet.totalQuestions,
      solvedCount: solvedMap.get(sheet._id.toString()) || 0,
      createdAt: sheet.createdAt,
      updatedAt: sheet.updatedAt,
    }));

    return res.status(200).json({
      success: true,
      data: { sheets: data },
    });
  } catch (error) {
    return next(error);
  }
};

export const getSheetBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const cached = await getCachedSheetWithQuestions(slug);

    if (!cached) {
      return res.status(404).json({
        success: false,
        message: 'Sheet not found.',
      });
    }

    const { sheet, questions } = cached;

    const progressList = await UserProgress.find({
      userId: req.user.id,
      sheetId: sheet._id,
    })
      .select('questionId status notes solvedAt')
      .lean();

    const progressMap = new Map(
      progressList.map((entry) => [entry.questionId.toString(), entry])
    );

    const topicsMap = new Map();
    let solvedCount = 0;

    for (const q of questions) {
      const progress = progressMap.get(q._id.toString());
      const status = progress?.status || 'UNSOLVED';
      if (status === 'SOLVED') {
        solvedCount += 1;
      }

      const questionPayload = {
        id: q._id.toString(),
        topic: q.topic,
        title: q.title,
        difficulty: q.difficulty,
        platformUrl: q.platformUrl,
        companyTags: q.companyTags,
        orderIndex: q.orderIndex,
        status,
        notes: progress?.notes || '',
        solvedAt: progress?.solvedAt || null,
      };

      if (!topicsMap.has(q.topic)) {
        topicsMap.set(q.topic, {
          topic: q.topic,
          totalQuestions: 0,
          solvedCount: 0,
          questions: [],
        });
      }

      const bucket = topicsMap.get(q.topic);
      bucket.totalQuestions += 1;
      if (status === 'SOLVED') {
        bucket.solvedCount += 1;
      }
      bucket.questions.push(questionPayload);
    }

    return res.status(200).json({
      success: true,
      data: {
        sheet: {
          id: sheet._id.toString(),
          title: sheet.title,
          slug: sheet.slug,
          description: sheet.description,
          totalQuestions: sheet.totalQuestions,
          solvedCount,
        },
        topics: Array.from(topicsMap.values()),
      },
    });
  } catch (error) {
    return next(error);
  }
};
