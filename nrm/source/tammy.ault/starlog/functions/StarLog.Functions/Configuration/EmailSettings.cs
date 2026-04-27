namespace StarLog.Functions.Configuration;

public class EmailSettings
{
    public const string SectionName = "EmailSettings";

    public string SenderEmail { get; set; } = string.Empty;
}
