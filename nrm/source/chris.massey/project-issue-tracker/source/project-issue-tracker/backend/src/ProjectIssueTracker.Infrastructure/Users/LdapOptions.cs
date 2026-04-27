namespace ProjectIssueTracker.Infrastructure.Users;

public sealed class LdapOptions
{
    public const string SectionName = "Ldap";

    public string Server { get; set; } = string.Empty;       // e.g. ldap://entkcprddom1a.sbdentapps.com:389
    public string SearchBase { get; set; } = string.Empty;   // e.g. OU=SEABOARD,DC=SBDENTAPPS,DC=com
    public string SearchAttribute { get; set; } = "sAMAccountName";
    public string DefaultDomain { get; set; } = string.Empty; // e.g. SBDENTAPPS.COM — used as UPN fallback
}
