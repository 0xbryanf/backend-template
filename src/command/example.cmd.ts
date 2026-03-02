import type { CommandConfig } from 'types/tree';

// This is an example command file. Copy and rename it to create new commands.
// Run with: npm run dev:cmd example
const config: CommandConfig = {
  actions: [
    {
      schema: 'Example',
      model: 'Example',
      action: 'exampleAction',
      values: {
        key: 'value',
      },
    },
  ],
};

export default config;
