/**
 * Minimal mock of the vscode module for unit testing.
 * Only stubs the APIs actually used by our source modules.
 */

const _configStore: Record<string, any> = {};

export const workspace = {
  getConfiguration: (section?: string) => ({
    get: <T>(key: string, defaultValue?: T): T | undefined => {
      const fullKey = section ? `${section}.${key}` : key;
      return fullKey in _configStore ? _configStore[fullKey] : defaultValue;
    },
  }),
};

/** Test helper: set a config value that workspace.getConfiguration will return. */
export function __setConfig(section: string, key: string, value: any): void {
  _configStore[`${section}.${key}`] = value;
}

/** Test helper: clear all mock config. */
export function __clearConfig(): void {
  for (const k of Object.keys(_configStore)) {
    delete _configStore[k];
  }
}
