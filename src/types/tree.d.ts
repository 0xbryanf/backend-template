export interface ActionEntry {
  schema: string;
  model: string;
  action: string;
  values: Record<string, unknown>;
}

export interface CommandConfig {
  actions: ActionEntry[];
}

export type ActionFunction = (values: Record<string, unknown>) => Promise<unknown>;

export interface SchemaModel {
  descriptor: Record<string, unknown>;
  relation: Record<string, unknown>;
  actions: Record<string, ActionFunction>;
}

export type ActionTreeType = Record<string, SchemaModel>;
