/**
 * Telemetry service — tracks usage events, errors, and performance metrics.
 * In production, this would send data to Application Insights or similar.
 * Currently buffers events in-memory with console logging.
 */

export interface TelemetryEvent {
  name: string;
  properties?: Record<string, string>;
  measurements?: Record<string, number>;
  timestamp: Date;
}

export interface ErrorEvent {
  message: string;
  stack?: string;
  source: string;
  timestamp: Date;
}

class TelemetryService {
  private events: TelemetryEvent[] = [];
  private errors: ErrorEvent[] = [];
  private sessionId: string;
  private sessionStart: Date;

  constructor() {
    this.sessionId = this.generateId();
    this.sessionStart = new Date();
    this.setupGlobalErrorHandling();
  }

  /**
   * Track a named event with optional properties and measurements.
   */
  trackEvent(
    name: string,
    properties?: Record<string, string>,
    measurements?: Record<string, number>
  ): void {
    const event: TelemetryEvent = {
      name,
      properties: {
        ...properties,
        sessionId: this.sessionId,
      },
      measurements,
      timestamp: new Date(),
    };
    this.events.push(event);

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Telemetry] ${name}`, properties || '', measurements || '');
    }

    // TODO: Send to Application Insights in production
    // appInsights.trackEvent({ name, properties, measurements });
  }

  /**
   * Track an error occurrence.
   */
  trackError(error: Error | string, source: string): void {
    const errorEvent: ErrorEvent = {
      message: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
      source,
      timestamp: new Date(),
    };
    this.errors.push(errorEvent);

    if (process.env.NODE_ENV === 'development') {
      console.warn(`[Telemetry Error] ${source}:`, errorEvent.message);
    }
  }

  /**
   * Track how long an operation takes.
   */
  trackDuration(name: string, durationMs: number, properties?: Record<string, string>): void {
    this.trackEvent(name, properties, { durationMs });
  }

  /**
   * Create a timer that can be stopped to auto-record duration.
   */
  startTimer(name: string, properties?: Record<string, string>): () => void {
    const start = performance.now();
    return () => {
      const duration = performance.now() - start;
      this.trackDuration(name, Math.round(duration), properties);
    };
  }

  /**
   * Track page/view navigation.
   */
  trackPageView(viewName: string): void {
    this.trackEvent('page_view', { viewName });
  }

  /**
   * Common analysis events
   */
  trackAnalysisStarted(): () => void {
    this.trackEvent('analysis_started');
    return this.startTimer('analysis_duration');
  }

  trackAnalysisCompleted(clauseCount: number, flaggedCount: number): void {
    this.trackEvent('analysis_completed', {}, { clauseCount, flaggedCount });
  }

  trackAnalysisFailed(error: string): void {
    this.trackEvent('analysis_failed', { error });
  }

  trackExport(format: string): void {
    this.trackEvent('report_exported', { format });
  }

  trackFeedbackSubmitted(rating: string, clauseId: string): void {
    this.trackEvent('feedback_submitted', { rating, clauseId });
  }

  trackClauseLibraryAction(action: string, clauseId?: string): void {
    this.trackEvent('library_action', { action, clauseId: clauseId || '' });
  }

  /**
   * Get session summary.
   */
  getSessionSummary(): {
    sessionId: string;
    duration: number;
    eventCount: number;
    errorCount: number;
  } {
    return {
      sessionId: this.sessionId,
      duration: Date.now() - this.sessionStart.getTime(),
      eventCount: this.events.length,
      errorCount: this.errors.length,
    };
  }

  /**
   * Flush all events (would send to backend in production).
   */
  async flush(): Promise<void> {
    if (this.events.length === 0 && this.errors.length === 0) return;

    if (process.env.NODE_ENV === 'development') {
      console.log(
        `[Telemetry] Flushing ${this.events.length} events, ${this.errors.length} errors`
      );
    }

    // TODO: POST to backend
    // await fetch('/api/telemetry', { method: 'POST',  body: JSON.stringify({ events: this.events, errors: this.errors }) });

    this.events = [];
    this.errors = [];
  }

  private setupGlobalErrorHandling(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event) => {
        this.trackError(event.error || event.message, 'window.onerror');
      });
      window.addEventListener('unhandledrejection', (event) => {
        this.trackError(
          event.reason instanceof Error ? event.reason : String(event.reason),
          'unhandledrejection'
        );
      });
    }
  }

  private generateId(): string {
    return `s-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

export const telemetryService = new TelemetryService();
