// Core Express app — exported for testing (supertest), does NOT listen on a port.
// All error handling is internal; the caller mounts it and starts the server.

import helmet from 'helmet';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import env from './config/env.js';
import connectDb from './config/db.js';
import errorHandler from './middleware/errorHandler.js';
import { sendData, paginateMeta } from './utils/ApiResponse.js';
import { notFoundHandler } from './middleware/errorHandler.js';

const app = express();

// Basic middlewares
app.use(helmet());
app.use(cors({ origin: env.clientOrigin }));
app.use(express.json({ limit: '10kb' }));
app.use(mongoSanitize());

// Rate limiting: strict on auth, mild on everything else
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many auth attempts, please try again later.' } } });
const generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' } } });

app.use('/api/v1/auth', authLimiter);
app.use('/api/v1/', generalLimiter);

// Health / liveness probe — unauthenticated
app.get('/api/v1/health', (req, res) => sendData(res, 200, { ok: true }));

// NOTE: Routes are mounted by routes/index.js; see that file for the full API contract.

// 404 handler for routes not matched above
app.use('/api/v1/', notFoundHandler);

// Centralised error handler — always mounted last
app.use(errorHandler);

export { app };
