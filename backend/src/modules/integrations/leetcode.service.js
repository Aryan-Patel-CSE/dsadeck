const LEETCODE_GRAPHQL_URL = 'https://leetcode.com/graphql';
const REQUEST_TIMEOUT_MS = 10000;

const LEETCODE_PROFILE_AND_RECENT_QUERY = `
  query userProfileAndRecentAc($username: String!, $limit: Int!) {
    matchedUser(username: $username) {
      username
      submitStats: submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
    }
    recentAcSubmissionList(username: $username, limit: $limit) {
      title
      titleSlug
      timestamp
    }
  }
`;

export class LeetCodeError extends Error {
  constructor(message, statusCode = 502) {
    super(message);
    this.name = 'LeetCodeError';
    this.statusCode = statusCode;
  }
}

const parseStats = (acSubmissionNum = []) => {
  const stats = { easy: 0, medium: 0, hard: 0, total: 0 };
  for (const item of acSubmissionNum) {
    const count = Number(item?.count) || 0;
    if (item?.difficulty === 'Easy') stats.easy = count;
    else if (item?.difficulty === 'Medium') stats.medium = count;
    else if (item?.difficulty === 'Hard') stats.hard = count;
    else if (item?.difficulty === 'All') stats.total = count;
  }
  return stats;
};

export const fetchLeetCodeData = async (username, limit = 20) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(LEETCODE_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Referer: `https://leetcode.com/u/${encodeURIComponent(username)}/`,
        'User-Agent': 'DSADeck-Tracker/1.0',
      },
      body: JSON.stringify({
        query: LEETCODE_PROFILE_AND_RECENT_QUERY,
        variables: { username, limit },
      }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new LeetCodeError('LeetCode took too long to respond. Please try again in a moment.', 504);
    }
    throw new LeetCodeError('Unable to reach LeetCode right now. Please try again later.', 502);
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 429) {
    throw new LeetCodeError('LeetCode rate-limited this request. Please wait a couple of minutes and try again.', 429);
  }

  if (!response.ok) {
    throw new LeetCodeError(`LeetCode returned an unexpected status (${response.status}).`, 502);
  }

  const json = await response.json().catch(() => null);
  if (!json || (Array.isArray(json.errors) && json.errors.length > 0 && !json.data?.matchedUser)) {
    const errMsg = json?.errors?.[0]?.message || 'Failed to read data from LeetCode.';
    if (/not exist|not found/i.test(errMsg)) {
      throw new LeetCodeError(`LeetCode user "${username}" was not found.`, 404);
    }
    throw new LeetCodeError(errMsg, 502);
  }

  const matchedUser = json.data?.matchedUser;
  if (!matchedUser) {
    throw new LeetCodeError(`LeetCode user "${username}" was not found.`, 404);
  }

  const recentRaw = Array.isArray(json.data?.recentAcSubmissionList)
    ? json.data.recentAcSubmissionList
    : [];

  // keep latest submission per slug
  const bySlug = new Map();
  for (const sub of recentRaw) {
    const slug = typeof sub?.titleSlug === 'string' ? sub.titleSlug.trim().toLowerCase() : null;
    if (!slug) continue;
    const ts = Number(sub.timestamp) ? Number(sub.timestamp) * 1000 : Date.now();
    const existing = bySlug.get(slug);
    if (!existing || ts > existing.timestampMs) {
      bySlug.set(slug, {
        title: sub.title || slug,
        titleSlug: slug,
        timestampMs: ts,
      });
    }
  }

  return {
    username: matchedUser.username || username,
    stats: parseStats(matchedUser.submitStats?.acSubmissionNum),
    recentAccepted: Array.from(bySlug.values()),
  };
};
