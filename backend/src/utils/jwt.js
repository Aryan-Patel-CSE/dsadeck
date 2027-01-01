import jwt from 'jsonwebtoken';

const getAccessSecret = () => {
  if (!process.env.JWT_ACCESS_SECRET) {
    throw new Error('JWT_ACCESS_SECRET is not defined in environment variables.');
  }
  return process.env.JWT_ACCESS_SECRET;
};

const getRefreshSecret = () => {
  if (!process.env.JWT_REFRESH_SECRET) {
    throw new Error('JWT_REFRESH_SECRET is not defined in environment variables.');
  }
  return process.env.JWT_REFRESH_SECRET;
};

export const generateAccessToken = (payload) => {
  return jwt.sign(payload, getAccessSecret(), {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  });
};

export const generateRefreshToken = (payload) => {
  return jwt.sign(payload, getRefreshSecret(), {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });
};

export const generateTokens = (user) => {
  const payload = {
    sub: user._id.toString(),
    email: user.email,
  };

  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, getAccessSecret(), { algorithms: ['HS256'] });
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, getRefreshSecret(), { algorithms: ['HS256'] });
};
