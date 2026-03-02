import path from 'path';
import fs from 'fs';
import type { CommandConfig } from 'types/tree';
import { runAction } from './runAction.util';
import { ActionTree } from 'schema/index';
import logger from './logger.util';

const COMMAND_DIR = path.resolve(__dirname, '../command');
const VALID_NAME_RE = /^[a-zA-Z0-9_-]+$/;

function getAvailableCommands(): string[] {
  if (!fs.existsSync(COMMAND_DIR)) {
    return [];
  }
  return fs
    .readdirSync(COMMAND_DIR)
    .filter((f) => f.endsWith('.cmd.ts') || f.endsWith('.cmd.js'))
    .map((f) => f.replace(/\.cmd\.(ts|js)$/, ''));
}

function validateCommandName(name: string): void {
  if (!VALID_NAME_RE.test(name)) {
    throw new Error(
      `Invalid command name '${name}'. Only alphanumeric characters, hyphens, and underscores are allowed.`
    );
  }

  const available = getAvailableCommands();
  if (!available.includes(name)) {
    const list = available.length ? available.join(', ') : 'none';
    throw new Error(`Command '${name}' not found. Available commands: ${list}`);
  }
}

export async function runFunction(commandName: string): Promise<void> {
  // Strip file extension if provided (e.g. "example.cmd.ts" → "example")
  const name = commandName.replace(/\.cmd\.(ts|js)$/, '');

  validateCommandName(name);

  const modulePath = path.resolve(COMMAND_DIR, `${name}.cmd`);
  const module = (await import(modulePath)) as { default?: CommandConfig };

  const config = module?.default;
  if (!config || !Array.isArray(config.actions)) {
    throw new Error(
      `Command '${name}' does not export a valid config object with an 'actions' array.`
    );
  }

  logger.info({ command: name, actionCount: config.actions.length }, 'Running command');

  for (const entry of config.actions) {
    await runAction(ActionTree, entry);
  }
}
