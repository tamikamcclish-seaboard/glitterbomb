/**
 * Tests for the telemetry service
 */

import { telemetryService } from '../../services/telemetryService';

describe('telemetryService', () => {
  describe('trackEvent', () => {
    it('tracks an event without error', () => {
      expect(() => {
        telemetryService.trackEvent('test_event', { source: 'unit-test' });
      }).not.toThrow();
    });

    it('tracks an event with measurements', () => {
      expect(() => {
        telemetryService.trackEvent(
          'test_event_with_metrics',
          { source: 'unit-test' },
          { duration: 1500, count: 5 }
        );
      }).not.toThrow();
    });
  });

  describe('trackError', () => {
    it('tracks a string error', () => {
      expect(() => {
        telemetryService.trackError('Something went wrong', 'test');
      }).not.toThrow();
    });

    it('tracks an Error object', () => {
      expect(() => {
        telemetryService.trackError(new Error('Test error'), 'test');
      }).not.toThrow();
    });
  });

  describe('trackDuration', () => {
    it('tracks a named duration', () => {
      expect(() => {
        telemetryService.trackDuration('test_operation', 250);
      }).not.toThrow();
    });
  });

  describe('startTimer', () => {
    it('returns a stop function', () => {
      const stop = telemetryService.startTimer('timed_operation');
      expect(typeof stop).toBe('function');

      // Calling stop should not throw
      expect(() => stop()).not.toThrow();
    });
  });

  describe('trackPageView', () => {
    it('tracks page views without error', () => {
      expect(() => {
        telemetryService.trackPageView('summary');
        telemetryService.trackPageView('library');
        telemetryService.trackPageView('compare');
      }).not.toThrow();
    });
  });

  describe('analysis tracking', () => {
    it('tracks analysis lifecycle', () => {
      const stop = telemetryService.trackAnalysisStarted();
      expect(typeof stop).toBe('function');
      stop();

      expect(() => {
        telemetryService.trackAnalysisCompleted(10, 3);
      }).not.toThrow();
    });

    it('tracks analysis failure', () => {
      expect(() => {
        telemetryService.trackAnalysisFailed('API Error');
      }).not.toThrow();
    });
  });

  describe('trackExport', () => {
    it('tracks export events', () => {
      expect(() => {
        telemetryService.trackExport('text');
        telemetryService.trackExport('csv');
        telemetryService.trackExport('json');
        telemetryService.trackExport('html');
      }).not.toThrow();
    });
  });

  describe('trackFeedbackSubmitted', () => {
    it('tracks feedback submission', () => {
      expect(() => {
        telemetryService.trackFeedbackSubmitted('accurate', 'clause-1');
        telemetryService.trackFeedbackSubmitted('inaccurate', 'clause-2');
      }).not.toThrow();
    });
  });

  describe('getSessionSummary', () => {
    it('returns a valid session summary', () => {
      const summary = telemetryService.getSessionSummary();

      expect(summary.sessionId).toBeTruthy();
      expect(summary.eventCount).toBeGreaterThanOrEqual(0);
      expect(summary.errorCount).toBeGreaterThanOrEqual(0);
      expect(summary.duration).toBeGreaterThanOrEqual(0);
    });
  });
});
