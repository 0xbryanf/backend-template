import logger from 'utils/logger.util';

export function logStep(step: string, details?: Record<string, unknown>): void {
  logger.info({ step, ...details }, `✓ ${step}`);
}
