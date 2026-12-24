// Centralised error handler: unknown -> INTERNAL 500, otherwise map ApiError to the envelope.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof SyntaxError) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid JSON body' } });
  }
  if (err.isOperational) {
    return res.status(err.status).json({ success: false, error: { code: err.code, message: err.message, details: err.details } });
  }
  // eslint-disable-next-line no-console
  console.error('[errorHandler] unexpected error:', err);
  return res.status(500).json({ success: false, error: { code: 'INTERNAL', message: 'Internal server error' } });
}

export function notFoundHandler(req, res, next) {
  next(new ApiErrorNotFound(req.path));
}

import { ApiError } from '../utils/ApiError.js';
class ApiErrorNotFound extends ApiError {
  constructor(path) {
    super(404, 'NOT_FOUND', 'Route not found');
  }
}
