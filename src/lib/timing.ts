// Lightweight helper to add Server-Timing headers to API responses
export class ServerTimer {
  private entries: string[] = [];

  async measure<T>(name: string, fn: () => PromiseLike<T>): Promise<T> {
    const start = performance.now();
    try {
      return await fn();
    } finally {
      const dur = (performance.now() - start).toFixed(1);
      this.entries.push(`${name};dur=${dur}`);
    }
  }

  header(): string {
    return this.entries.join(", ");
  }
}
