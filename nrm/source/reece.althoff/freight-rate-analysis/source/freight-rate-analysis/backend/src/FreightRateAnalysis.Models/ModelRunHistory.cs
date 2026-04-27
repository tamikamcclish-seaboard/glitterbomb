namespace FreightRateAnalysis.Models;
public enum ModelRunStatus { Queued, Running, Complete, Failed }
public record ModelRunHistory(string RunId, string TriggeredBy, DateTime StartedAt, DateTime? CompletedAt, ModelRunStatus Status, int? DurationSeconds);
