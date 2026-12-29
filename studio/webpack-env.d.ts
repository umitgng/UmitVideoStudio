// Remotion bundles with webpack, which provides require.context for discovering files at build time.
declare namespace NodeJS {
  interface Require {
    context(
      directory: string,
      useSubdirectories: boolean,
      regExp: RegExp,
    ): {
      keys(): string[];
      <T = unknown>(id: string): T;
    };
  }
}
