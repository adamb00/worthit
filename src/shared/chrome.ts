export const chromeApi: typeof chrome | undefined =
  typeof globalThis !== 'undefined' && 'chrome' in globalThis
    ? (globalThis as any).chrome
    : undefined;
