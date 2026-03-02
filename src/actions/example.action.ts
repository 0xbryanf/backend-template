import logger from '../utils/logger.util';

export async function exampleAction(values: Record<string, unknown>) {
  logger.info({ msg: 'Executing exampleAction with values:', values });
  return { success: true, message: 'Example action executed successfully', input: values };
}
