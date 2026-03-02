import type { ActionEntry, ActionTreeType } from 'types/tree';
import logger from './logger.util';

export async function runAction(
  actionTree: ActionTreeType,
  entry: ActionEntry
): Promise<void> {
  const { schema, model, action, values } = entry;

  const schemaNode = actionTree[schema];
  if (!schemaNode) {
    throw new Error(`Schema '${schema}' not found in ActionTree`);
  }

  const modelNode = actionTree[model];
  if (!modelNode) {
    throw new Error(`Model '${model}' not found in ActionTree`);
  }

  const actionFn = modelNode.actions[action];
  if (typeof actionFn !== 'function') {
    throw new Error(`Action '${action}' not found in model '${model}'`);
  }

  logger.info({ schema, model, action }, 'Executing action');
  await actionFn(values);
  logger.info({ schema, model, action }, 'Action completed');
}
