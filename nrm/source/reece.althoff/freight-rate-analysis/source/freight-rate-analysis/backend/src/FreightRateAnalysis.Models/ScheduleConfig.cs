namespace FreightRateAnalysis.Models;
public record ScheduleConfig(string Id, string CronExpression, bool AutoRunEnabled, string TimeZone, string LastUpdatedBy, DateTime LastUpdatedAt);
