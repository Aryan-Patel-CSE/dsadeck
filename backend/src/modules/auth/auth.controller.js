import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { OAuth2Client } from 'google-auth-library';
import { User } from '../../models/User.model.js';
import { generateTokens, verifyRefreshToken } from '../../utils/jwt.js';

const SALT_ROUNDS = 10;

// Fast SHA-256 hash for high-entropy JWT refresh tokens
// (avoids slow pure-JS bcrypt + bcrypt's 72-byte truncation limit)
const hashRefreshToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

const verifyStoredRefreshToken = async (incomingToken, storedHash) => {
  if (!storedHash) return false;
  // Backward compatibility for existing bcrypt-hashed refresh tokens
  if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$')) {
    return bcrypt.compare(incomingToken, storedHash);
  }
  const incomingHash = hashRefreshToken(incomingToken);
  const a = Buffer.from(incomingHash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// Reuse a singleton OAuth2Client so Google public certs stay cached in memory
let googleClient = null;
let googleClientId = null;
const getGoogleClient = (clientId) => {
  if (!googleClient || googleClientId !== clientId) {
    googleClient = new OAuth2Client(clientId);
    googleClientId = clientId;
  }
  return googleClient;
};

export const sanitizeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  authProvider: user.authProvider || 'local',
  avatarUrl: user.avatarUrl || null,
  leetcodeUsername: user.leetcodeUsername || null,
  leetcodeLastSyncedAt: user.leetcodeLastSyncedAt || null,
  leetcodeStats: user.leetcodeUsername
    ? {
        easy: user.leetcodeStats?.easy ?? 0,
        medium: user.leetcodeStats?.medium ?? 0,
        hard: user.leetcodeStats?.hard ?? 0,
        total: user.leetcodeStats?.total ?? 0,
      }
    : null,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email }).select('_id').lean();
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const userId = new mongoose.Types.ObjectId();
    const { accessToken, refreshToken } = generateTokens({ _id: userId, email });
    const user = await User.create({
      _id: userId,
      name,
      email,
      passwordHash,
      refreshToken: hashRefreshToken(refreshToken),
    });

    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      data: {
        user: sanitizeUser(user),
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.passwordHash) {
      return res.status(401).json({
        success: false,
        message: 'This account uses Google Sign-In. Please click "Sign in with Google".',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = hashRefreshToken(refreshToken);
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        user: sanitizeUser(user),
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const googleAuth = async (req, res, next) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({
        success: false,
        message: 'Google Sign-In is not configured on the server. Add GOOGLE_CLIENT_ID to backend/.env.',
      });
    }

    const { credential } = req.body;
    const client = getGoogleClient(clientId);

    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired Google credential. Please try signing in again.',
      });
    }

    if (!payload?.sub || !payload?.email || !payload.email_verified) {
      return res.status(401).json({
        success: false,
        message: 'Your Google account email could not be verified.',
      });
    }

    const googleId = payload.sub;
    const email = payload.email.toLowerCase().trim();
    const name = (payload.name || email.split('@')[0]).trim();
    const avatarUrl = payload.picture || null;

    let user = await User.findOne({
      $or: [{ googleId }, { email }],
    });

    let accessToken;
    let refreshToken;

    if (!user) {
      const userId = new mongoose.Types.ObjectId();
      ({ accessToken, refreshToken } = generateTokens({ _id: userId, email }));
      user = await User.create({
        _id: userId,
        name,
        email,
        googleId,
        authProvider: 'google',
        avatarUrl,
        passwordHash: null,
        refreshToken: hashRefreshToken(refreshToken),
      });
    } else {
      if (!user.googleId) {
        user.googleId = googleId;
      }
      if (avatarUrl && user.avatarUrl !== avatarUrl) {
        user.avatarUrl = avatarUrl;
      }
      ({ accessToken, refreshToken } = generateTokens(user));
      user.refreshToken = hashRefreshToken(refreshToken);
      await user.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Signed in with Google successfully.',
      data: {
        user: sanitizeUser(user),
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Always return a generic success message to avoid leaking account existence
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account exists for that email, a password reset link has been generated.',
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.passwordResetTokenHash = tokenHash;
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
    await user.save();

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')[0]
      .trim()
      .replace(/\/$/, '');
    const resetUrl = `${clientUrl}/auth?resetToken=${rawToken}`;

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Password Reset] ${email} -> ${resetUrl}`);
    }

    return res.status(200).json({
      success: true,
      message:
        process.env.NODE_ENV === 'production'
          ? 'If an account exists for that email, a password reset link has been sent.'
          : 'Reset token generated (dev mode). You can reset your password right below.',
      data:
        process.env.NODE_ENV === 'production'
          ? {}
          : { devResetToken: rawToken, resetUrl },
    });
  } catch (error) {
    return next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'This reset link is invalid or has expired. Please request a new one.',
      });
    }

    user.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    user.passwordResetTokenHash = null;
    user.passwordResetExpiresAt = null;
    user.refreshToken = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully. You can now sign in with your new password.',
    });
  } catch (error) {
    return next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (error) {
      return res.status(401).json({
        success: false,
        message:
          error.name === 'TokenExpiredError'
            ? 'Refresh token expired. Please log in again.'
            : 'Invalid refresh token.',
      });
    }

    const user = await User.findById(decoded.sub);
    if (!user || !user.refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or revoked refresh token.',
      });
    }

    const isMatch = await verifyStoredRefreshToken(refreshToken, user.refreshToken);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token does not match active session.',
      });
    }

    const tokens = generateTokens(user);
    user.refreshToken = hashRefreshToken(tokens.refreshToken);
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Token refreshed successfully.',
      data: tokens,
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { refreshToken: null });

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash -refreshToken');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    return next(error);
  }
};
