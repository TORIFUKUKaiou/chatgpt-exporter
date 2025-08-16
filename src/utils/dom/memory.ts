/**
 * Memory management utilities for large conversation processing
 */
export class ConversationMemoryManager {
  private static readonly MAX_BATCH_SIZE = 100;
  private static readonly MEMORY_THRESHOLD_MB = 50;

  /**
   * Check current memory usage (approximate)
   */
  static getApproximateMemoryUsage(): number {
    if ('memory' in performance) {
      // @ts-ignore - performance.memory is available in Chrome
      return (performance.memory.usedJSHeapSize / 1024 / 1024);
    }
    return 0;
  }

  /**
   * Determine optimal batch size based on conversation size and memory
   */
  static getOptimalBatchSize(totalMessages: number): number {
    const memoryUsage = this.getApproximateMemoryUsage();

    if (memoryUsage > this.MEMORY_THRESHOLD_MB) {
      return Math.min(25, this.MAX_BATCH_SIZE);
    }

    if (totalMessages > 500) {
      return Math.min(50, this.MAX_BATCH_SIZE);
    }

    return this.MAX_BATCH_SIZE;
  }

  /**
   * Force garbage collection if available (Chrome DevTools)
   */
  static forceGarbageCollection(): void {
    if ('gc' in window) {
      // @ts-ignore - gc is available in Chrome DevTools
      window.gc();
    }
  }

  /**
   * Clean up large objects and force memory cleanup
   */
  static cleanup(): void {
    this.forceGarbageCollection();
  }
}