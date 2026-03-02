import type { SchemaModel } from 'types/tree';
import { exampleAction } from '../actions/example.action';

export const ExampleSchema: SchemaModel = {
  descriptor: {},
  relation: {},
  actions: {
    exampleAction,
  },
};
