import fs from 'node:fs';
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Sheet } from '../models/Sheet.model.js';
import { Question } from '../models/Question.model.js';
import { extractLeetCodeSlug } from '../utils/leetcode.js';

const kunalQuestions = JSON.parse(
  fs.readFileSync(new URL('../data/kunal-kushwaha-questions.json', import.meta.url), 'utf8')
);

const neetcodeQuestions = JSON.parse(
  fs.readFileSync(new URL('../data/neetcode-150-questions.json', import.meta.url), 'utf8')
);

const loveBabbarQuestions = JSON.parse(
  fs.readFileSync(new URL('../data/love-babbar-450-questions.json', import.meta.url), 'utf8')
);

const blind75Questions = JSON.parse(
  fs.readFileSync(new URL('../data/blind-75-questions.json', import.meta.url), 'utf8')
);

const apnaCollege375Questions = JSON.parse(
  fs.readFileSync(new URL('../data/apna-college-375-questions.json', import.meta.url), 'utf8')
);

const striver180Questions = JSON.parse(
  fs.readFileSync(new URL('../data/striver-180-questions.json', import.meta.url), 'utf8')
);

const seedSheets = [
  {
    title: 'Striver 180: Master DSA Patterns',
    slug: 'striver-180',
    description:
      'Pattern-based 180-problem DSA roadmap spanning Arrays, Hashing, Binary Search, Sliding Window, Backtracking, Linked List, Stacks & Queues, Greedy, Heaps, Trees, BST, Graphs, DP, Tries, Strings, Bit Manipulation, and Math.',
    questions: striver180Questions,
  },
  {
    title: 'Kunal Kushwaha Java DSA',
    slug: 'kunal-kushwaha-java-dsa',
    description:
      'Complete topic-wise problem set extracted from Kunal Kushwaha\'s DSA-Bootcamp-Java GitHub assignments (Arrays, Searching, Sorting, Strings, Recursion, Bitwise, Math, Linked List, Stack & Queue, and Trees).',
    questions: kunalQuestions,
  },
  {
    title: 'NeetCode 150',
    slug: 'neetcode-150',
    description:
      'Complete 150 curated interview problems from the NeetCode 150 roadmap organized across 18 core patterns.',
    questions: neetcodeQuestions,
  },
  {
    title: 'Striver Sheet',
    slug: 'striver-sheet',
    description:
      'Comprehensive DSA sheet covering 15 topics including Arrays, Matrix, Strings, Searching & Sorting, LinkedList, Trees, BST, Greedy, Backtracking, Stacks & Queues, Heap, Graph, Trie, DP, and Bit Manipulation.',
    questions: loveBabbarQuestions,
  },
  {
    title: 'Blind 75',
    slug: 'blind-75',
    description:
      'High-yield 75 essential LeetCode interview problems organized by pattern for fast revision.',
    questions: blind75Questions,
  },
  {
    title: 'Apna College 375 DSA Sheet',
    slug: 'apna-college-375',
    description:
      'Comprehensive 375 DSA Sheet by Shradha Khapra & Aman Dhattarwal (Apna College) spanning 16 topics from Arrays to Segment Trees.',
    questions: apnaCollege375Questions,
  },
];

const seedDatabase = async () => {
  await connectDB();

  for (const sheetData of seedSheets) {
    const sheet = await Sheet.findOneAndUpdate(
      { slug: sheetData.slug },
      {
        $set: {
          title: sheetData.title,
          slug: sheetData.slug,
          description: sheetData.description,
          totalQuestions: sheetData.questions.length,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Question.deleteMany({ sheetId: sheet._id });

    const questionDocs = sheetData.questions.map((q, index) => ({
      ...q,
      leetcodeSlug: extractLeetCodeSlug(q.platformUrl),
      sheetId: sheet._id,
      orderIndex: index,
    }));

    await Question.insertMany(questionDocs);

    console.log(`Seeded "${sheet.title}" (${questionDocs.length} questions)`);
  }

  console.log('Seed completed successfully.');
};

seedDatabase()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
