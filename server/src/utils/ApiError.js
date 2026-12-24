// Centralised HTTP error class. Handlers map it to the JSON envelope.
export class ApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

export const badRequest = (message, details = []) => new ApiError(400, 'VALIDATION_ERROR', message, details);
export const unauthorized = (message = 'Authentication required') => new ApiError(401, 'UNAUTHENTICATED', message);
export const forbidden = (message = 'Access denied') => new ApiError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Resource not found') => new ApiError(404, 'NOT_FOUND', message);
export const conflict = (message = 'Conflict') => new ApiError(409, 'CONFLICT', message);
