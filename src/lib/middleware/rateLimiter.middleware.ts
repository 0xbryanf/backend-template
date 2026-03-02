import rateLimit from 'express-rate-limit';

// Applied globally to all routes: 100 requests per 15 minutes per IP.
export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

// Applied to auth routes: 10 attempts per 15 minutes per IP.
// Successful requests are not counted to allow normal login flows.
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
  skipSuccessfulRequests: true,
});
