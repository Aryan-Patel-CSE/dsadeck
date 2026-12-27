const LEETCODE_PROBLEM_REGEX = /leetcode\.com\/problems\/([^/?#]+)/i;

export const extractLeetCodeSlug = (url) => {
  if (typeof url !== 'string') return null;
  const match = url.match(LEETCODE_PROBLEM_REGEX);
  if (!match || !match[1]) return null;
  return match[1].trim().toLowerCase();
};
