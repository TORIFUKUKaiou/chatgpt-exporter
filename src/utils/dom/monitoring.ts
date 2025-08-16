/**
 * Performance monitoring and logging utilities for DOM parsing
 * Extracted from dom/index.ts - exact copy
 */

import { DOMParsingLog } from './types';

/**
 * Performance monitoring utilities
 */
export class ConversationPerformanceMonitor {
  private static startTime: number = 0;
  private static metrics: Map<string, number> = new Map();

  /**
   * Start performance monitoring
   */
  static start(operation: string): void {
    this.startTime = performance.now();
    this.metrics.set(`${operation}_start`, this.startTime);
  }

  /**
   * End performance monitoring and log results
   */
  static end(operation: string): number {
    const endTime = performance.now();
    const duration = endTime - this.startTime;
    this.metrics.set(`${operation}_duration`, duration);

    console.log(`Performance: ${operation} completed in ${duration.toFixed(2)}ms`);
    return duration;
  }

  /**
   * Get all performance metrics
   */
  static getMetrics(): Record<string, number> {
    return Object.fromEntries(this.metrics);
  }

  /**
   * Clear all metrics
   */
  static clear(): void {
    this.metrics.clear();
  }
}

/**
 * Enhanced logging system for DOM parsing operations
 * Integrates with ConversationPerformanceMonitor for comprehensive metrics
 * Requirements: 1.5, 1.6
 */
export class DOMParsingLogger {
  private static logs: DOMParsingLog[] = [];
  private static readonly MAX_LOGS = 100; // Limit log storage for memory management

  /**
   * Log selector strategy success/failure
   */
  static logSelectorStrategy(
    strategy: string,
    success: boolean,
    elementsFound: number,
    duration: number,
    errors: string[] = []
  ): void {
    const log: DOMParsingLog = {
      timestamp: new Date().toISOString(),
      type: 'selector_strategy',
      strategy,
      success,
      elementsFound,
      duration,
      errors: [...errors],
      performanceMetrics: ConversationPerformanceMonitor.getMetrics(),
    };

    this.addLog(log);

    if (success) {
      console.log(
        `✅ Selector strategy '${strategy}' succeeded: ${elementsFound} elements in ${duration.toFixed(2)}ms`
      );
    } else {
      console.warn(
        `❌ Selector strategy '${strategy}' failed in ${duration.toFixed(2)}ms:`,
        errors
      );
    }
  }

  /**
   * Log content extraction attempts
   */
  static logContentExtraction(
    messageType: 'user' | 'assistant',
    success: boolean,
    method: string,
    contentLength: number = 0,
    errors: string[] = []
  ): void {
    const log: DOMParsingLog = {
      timestamp: new Date().toISOString(),
      type: 'content_extraction',
      messageType,
      success,
      method,
      contentLength,
      errors: [...errors],
      performanceMetrics: ConversationPerformanceMonitor.getMetrics(),
    };

    this.addLog(log);

    if (success) {
      console.log(`✅ ${messageType} content extracted via '${method}': ${contentLength} chars`);
    } else {
      console.warn(`❌ ${messageType} content extraction failed via '${method}':`, errors);
    }
  }

  /**
   * Log parsing session summary
   */
  static logParsingSession(
    totalMessages: number,
    successfulMessages: number,
    strategy: string,
    duration: number,
    errors: string[]
  ): void {
    const log: DOMParsingLog = {
      timestamp: new Date().toISOString(),
      type: 'parsing_session',
      totalMessages,
      successfulMessages,
      strategy,
      duration,
      errors: [...errors],
      performanceMetrics: ConversationPerformanceMonitor.getMetrics(),
      success: successfulMessages > 0,
    };

    this.addLog(log);

    const successRate =
      totalMessages > 0 ? ((successfulMessages / totalMessages) * 100).toFixed(1) : '0';
    console.log(
      `📊 Parsing session completed: ${successfulMessages}/${totalMessages} messages (${successRate}%) using '${strategy}' in ${duration.toFixed(2)}ms`
    );

    if (errors.length > 0) {
      console.warn(`⚠️ Session errors (${errors.length}):`, errors.slice(0, 3)); // Show first 3 errors
    }
  }

  /**
   * Get all logs for debugging
   */
  static getLogs(): DOMParsingLog[] {
    return [...this.logs];
  }

  /**
   * Get logs by type
   */
  static getLogsByType(type: DOMParsingLog['type']): DOMParsingLog[] {
    return this.logs.filter(log => log.type === type);
  }

  /**
   * Clear all logs
   */
  static clearLogs(): void {
    this.logs = [];
    console.log('🧹 DOM parsing logs cleared');
  }

  /**
   * Get parsing statistics
   */
  static getParsingStatistics(): {
    totalSessions: number;
    successfulStrategies: string[];
    averagePerformance: number;
    commonErrors: string[];
  } {
    const sessionLogs = this.getLogsByType('parsing_session');
    const successfulStrategies = sessionLogs
      .filter(log => log.success)
      .map(log => log.strategy!)
      .filter((strategy, index, arr) => arr.indexOf(strategy) === index);

    const totalDuration = sessionLogs.reduce((sum, log) => sum + (log.duration || 0), 0);
    const averagePerformance = sessionLogs.length > 0 ? totalDuration / sessionLogs.length : 0;

    const allErrors = sessionLogs.flatMap(log => log.errors);
    const errorCounts = allErrors.reduce(
      (counts, error) => {
        counts[error] = (counts[error] || 0) + 1;
        return counts;
      },
      {} as Record<string, number>
    );

    const commonErrors = Object.entries(errorCounts)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 5)
      .map(([error]) => error);

    return {
      totalSessions: sessionLogs.length,
      successfulStrategies,
      averagePerformance,
      commonErrors,
    };
  }

  /**
   * Add log entry with memory management
   */
  private static addLog(log: DOMParsingLog): void {
    this.logs.push(log);

    // Maintain memory limit
    if (this.logs.length > this.MAX_LOGS) {
      this.logs = this.logs.slice(-this.MAX_LOGS);
    }
  }
}
