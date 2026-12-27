import { Sheet } from '../models/Sheet.model.js';
import { Question } from '../models/Question.model.js';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

let sheetsCache = null;
let sheetsCacheAt = 0;

const sheetQuestionsCache = new Map(); // slug -> { at, sheet, questions }
let questionMetaMap = null; // questionIdStr -> { sheetId, difficulty }
let questionMetaAt = 0;

export const invalidateCatalogCache = () => {
  sheetsCache = null;
  sheetsCacheAt = 0;
  sheetQuestionsCache.clear();
  questionMetaMap = null;
  questionMetaAt = 0;
};

export const getCachedSheets = async () => {
  if (sheetsCache && Date.now() - sheetsCacheAt < CACHE_TTL_MS) {
    return sheetsCache;
  }

  const sheets = await Sheet.find()
    .select('title slug description totalQuestions createdAt updatedAt')
    .sort({ createdAt: 1 })
    .lean();

  sheetsCache = sheets;
  sheetsCacheAt = Date.now();
  return sheets;
};

export const getCachedSheetWithQuestions = async (slug) => {
  const key = slug.toLowerCase();
  const cached = sheetQuestionsCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return { sheet: cached.sheet, questions: cached.questions };
  }

  const sheet = await Sheet.findOne({ slug: key })
    .select('title slug description totalQuestions')
    .lean();

  if (!sheet) {
    return null;
  }

  const questions = await Question.find({ sheetId: sheet._id })
    .select('topic title difficulty platformUrl companyTags orderIndex')
    .sort({ orderIndex: 1, createdAt: 1 })
    .lean();

  sheetQuestionsCache.set(key, {
    at: Date.now(),
    sheet,
    questions,
  });

  return { sheet, questions };
};

export const getCachedQuestionMetaMap = async () => {
  if (questionMetaMap && Date.now() - questionMetaAt < CACHE_TTL_MS) {
    return questionMetaMap;
  }

  const questions = await Question.find()
    .select('sheetId difficulty')
    .lean();

  const map = new Map();
  for (const q of questions) {
    map.set(q._id.toString(), {
      sheetId: q.sheetId,
      difficulty: q.difficulty,
    });
  }

  questionMetaMap = map;
  questionMetaAt = Date.now();
  return map;
};
