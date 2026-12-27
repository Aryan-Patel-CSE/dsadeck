import { z } from 'zod';

export const linkLeetCodeSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'Please enter your LeetCode username.')
    .max(60, 'LeetCode username is too long.')
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      'LeetCode username can only contain letters, numbers, hyphens, and underscores.'
    ),
});
