import { Request, Response, NextFunction } from 'express';
import { HttpException } from 'utils/httpException.util';
import logger from 'utils/logger.util';

export function errorHandlerMiddleware(
  err: Error | HttpException,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = req.headers['x-request-id'] as string | undefined;

  if (err instanceof HttpException) {
    logger.warn(
      { requestId, status: err.status, message: err.message, path: req.path },
      'HTTP exception'
    );
    res.status(err.status).json({ error: err.message, requestId });
    return;
  }

  logger.error(
    { requestId, err, path: req.path, method: req.method },
    'Unhandled server error'
  );

  res.status(500).json({
    error: 'Internal server error',
    requestId,
  });
}
