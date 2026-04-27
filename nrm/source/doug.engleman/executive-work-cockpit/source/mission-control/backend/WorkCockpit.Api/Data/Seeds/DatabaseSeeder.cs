using Microsoft.EntityFrameworkCore;
using WorkCockpit.Api.Models;

namespace WorkCockpit.Api.Data.Seeds;

/// <summary>
/// Seeds the database with the 15 canonical work items from SPEC.md Section 7.
/// Idempotent: runs only when WorkItems table is empty.
/// </summary>
public static class DatabaseSeeder
{
    private const string SeedUser = "seed";
    private const string SeedUserName = "System Seed";

    public static async Task SeedAsync(WorkCockpitDbContext db)
    {
        if (await db.WorkItems.AnyAsync())
            return;

        var t = DateTimeOffset.UtcNow;

        // Helper to offset from now
        DateTimeOffset Ago(int days, int h = 0) =>
            t.AddDays(-days).AddHours(-h);

        // ── Item 1: ERP Migration Phase 2 — Kickoff Gate ─────────────────
        // Blocked | High | VP of Technology | Age=62, Active=58, LastUpdate=3d
        var i1 = make(Guid.Parse("a1000001-0000-0000-0000-000000000001"),
            "ERP Migration Phase 2 — Kickoff Gate",
            "Blocked", "High",
            assigneeName: "VP of Technology",
            createdAt: Ago(62),
            lastUpdateAt: Ago(3),
            cadence: 5,
            description: "Phase 2 kickoff depends on vendor contract execution. Currently blocked in Legal review.",
            sourceOrigin: "Executive Priority");

        addTisr(i1, "New",     Ago(62), Ago(58));
        addTisr(i1, "Active",  Ago(58), Ago(55));
        addTisr(i1, "Blocked", Ago(55), null);

        addSh(i1, null,       "New",     Ago(62));
        addSh(i1, "New",      "Active",  Ago(58));
        addSh(i1, "Active",   "Blocked", Ago(55), holdReason: null);
        addLog(i1, "StatusChange", "Item moved to Blocked. Vendor contract held in Legal for 3 weeks.", Ago(55), "VP of Technology");
        addLog(i1, "UserUpdate",   "Legal confirmed contract review will complete by end of month.", Ago(3), SeedUserName);

        // ── Item 2: Q2 Capital Budget Approval ───────────────────────────
        // Delegated | High | CFO | Age=30, Active=30, LastUpdate=12d, Cadence=7 → Decay+5
        var i2 = make(Guid.Parse("a1000002-0000-0000-0000-000000000002"),
            "Q2 Capital Budget Approval",
            "Delegated", "High",
            assigneeName: "CFO",
            createdAt: Ago(30),
            lastUpdateAt: Ago(12),
            cadence: 7,
            delegatedAt: Ago(30),
            description: "Final Q2 capital budget requires CFO sign-off before Board presentation.",
            sourceOrigin: "Finance");

        addTisr(i2, "Delegated", Ago(30), null);
        addSh(i2, null,        "New",       Ago(30));
        addSh(i2, "New",       "Delegated", Ago(30));
        addLog(i2, "StatusChange", "Delegated to CFO for review and sign-off.", Ago(30), SeedUserName);
        addLog(i2, "UserUpdate",   "CFO acknowledged receipt — review in progress.", Ago(12), "CFO");

        // ── Item 3: New Carrier Contract Negotiation ─────────────────────
        // Delegated | High | VP Logistics | Age=21, Active=21, LastUpdate=15d, Cadence=5 → Decay+10
        var i3 = make(Guid.Parse("a1000003-0000-0000-0000-000000000003"),
            "New Carrier Contract Negotiation",
            "Delegated", "High",
            assigneeName: "VP Logistics",
            createdAt: Ago(21),
            lastUpdateAt: Ago(21),
            cadence: 5,
            delegatedAt: Ago(21),
            description: "Negotiate replacement carrier contract after incumbent's rate increase.",
            sourceOrigin: "Supply Chain");

        addTisr(i3, "Delegated", Ago(21), null);
        addSh(i3, null,        "New",       Ago(21));
        addSh(i3, "New",       "Delegated", Ago(21));
        addLog(i3, "StatusChange", "Delegated to VP Logistics immediately on capture.", Ago(21), SeedUserName);

        // ── Item 4: Annual Benefits Enrollment System Review ─────────────
        // Delegated | Medium | HR Director | Age=45, Active=45, LastUpdate=1d, Cadence=10 → Healthy
        var i4 = make(Guid.Parse("a1000004-0000-0000-0000-000000000004"),
            "Annual Benefits Enrollment System Review",
            "Delegated", "Medium",
            assigneeName: "HR Director",
            createdAt: Ago(45),
            lastUpdateAt: Ago(1),
            cadence: 10,
            delegatedAt: Ago(44),
            description: "Review open enrollment system for FY2026 improvements. Delegated to HR for vendor assessment.",
            sourceOrigin: "HR");

        addTisr(i4, "Delegated", Ago(45), null);
        addSh(i4, null,       "New",       Ago(45));
        addSh(i4, "New",      "Delegated", Ago(44));
        addLog(i4, "StatusChange", "Delegated to HR Director for vendor assessment.", Ago(44), SeedUserName);
        addLog(i4, "UserUpdate",   "Vendor shortlist reviewed; final selection recommendation due by Friday.", Ago(1), "HR Director");

        // ── Item 5: Data Center Lease Renewal — East Campus ──────────────
        // On Hold | Medium | Facilities Director | Age=38, Active=13, HoldCycles=1, 25d on hold → Overdue
        var i5 = make(Guid.Parse("a1000005-0000-0000-0000-000000000005"),
            "Data Center Lease Renewal — East Campus",
            "On Hold", "Medium",
            assigneeName: "Facilities Director",
            createdAt: Ago(38),
            lastUpdateAt: Ago(25),
            description: "East campus data center lease expires Q3. Awaiting real estate counsel review before negotiating.",
            sourceOrigin: "Facilities");

        addTisr(i5, "Active",  Ago(38), Ago(25));
        addTisr(i5, "On Hold", Ago(25), null);

        addSh(i5, null,      "New",     Ago(38));
        addSh(i5, "New",     "Active",  Ago(38));
        addSh(i5, "Active",  "On Hold", Ago(25), holdReason: "Waiting for real estate counsel to complete lease review before proceeding.");
        addLog(i5, "StatusChange", "Placed on hold — awaiting legal review from real estate counsel.", Ago(25), SeedUserName);

        // ── Item 6: IT Security Incident Response Plan Update ────────────
        // On Hold | High | CISO | Age=32, Active=10, HoldCycles=1, 22d on hold → Overdue
        var i6 = make(Guid.Parse("a1000006-0000-0000-0000-000000000006"),
            "IT Security Incident Response Plan Update",
            "On Hold", "High",
            assigneeName: "CISO",
            createdAt: Ago(32),
            lastUpdateAt: Ago(22),
            description: "Annual update to the incident response plan. CISO must sign off on changes.",
            sourceOrigin: "IT Security");

        addTisr(i6, "Active",  Ago(32), Ago(22));
        addTisr(i6, "On Hold", Ago(22), null);

        addSh(i6, null,     "New",     Ago(32));
        addSh(i6, "New",    "Active",  Ago(32));
        addSh(i6, "Active", "On Hold", Ago(22), holdReason: "CISO on leave — plan review requires in-person sign-off upon return.");
        addLog(i6, "StatusChange", "On hold pending CISO return from leave.", Ago(22), SeedUserName);

        // ── Item 7: Customer Portal Launch — Executive Sign-Off ──────────
        // Active | High | Unassigned | Age=12, Active=12, LastUpdate=0
        var i7 = make(Guid.Parse("a1000007-0000-0000-0000-000000000007"),
            "Customer Portal Launch — Executive Sign-Off",
            "Active", "High",
            createdAt: Ago(12),
            lastUpdateAt: t,
            description: "Final executive approval required before customer portal goes live.",
            sourceOrigin: "Digital Transformation");

        addTisr(i7, "Active", Ago(12), null);
        addSh(i7, null,    "New",    Ago(12));
        addSh(i7, "New",   "Active", Ago(12));
        addLog(i7, "UserUpdate", "Reviewed portal demo with product team. Sign-off meeting scheduled for this week.", t, SeedUserName);

        // ── Item 8: AI Pilot Project — Scope Definition ──────────────────
        // New | Medium | Unassigned | Age=2, Active=0 (clock not running in New)
        var i8 = make(Guid.Parse("a1000008-0000-0000-0000-000000000008"),
            "AI Pilot Project — Scope Definition",
            "New", "Medium",
            createdAt: Ago(2),
            lastUpdateAt: Ago(2),
            description: "Define scope for an AI productivity pilot. No action taken yet.",
            sourceOrigin: "Innovation");

        addTisr(i8, "New", Ago(2), null);
        addSh(i8, null, "New", Ago(2));
        addLog(i8, "UserUpdate", "Captured from strategy session. Scope discussion scheduled next week.", Ago(2), SeedUserName);

        // ── Item 9: IBMi AS/400 Decommission Planning ─────────────────────
        // Delegated | Medium | Enterprise Architect | Age=90, Active=88, HoldCycles=1, LastUpdate=8d, Cadence=7 → Decay+1, Red
        var i9 = make(Guid.Parse("a1000009-0000-0000-0000-000000000009"),
            "IBMi AS/400 Decommission Planning",
            "Delegated", "Medium",
            assigneeName: "Enterprise Architect",
            createdAt: Ago(90),
            lastUpdateAt: Ago(8),
            cadence: 7,
            delegatedAt: Ago(90),
            description: "Multi-year decommission of IBMi infrastructure. Requires phased migration planning.",
            sourceOrigin: "Infrastructure");

        addTisr(i9, "Delegated", Ago(90), Ago(52));   // 38 days
        addTisr(i9, "On Hold",   Ago(52), Ago(50));   // 2 days (non-active)
        addTisr(i9, "Delegated", Ago(50), null);       // 50 days → total active = 88

        addSh(i9, null,        "New",       Ago(90));
        addSh(i9, "New",       "Delegated", Ago(90));
        addSh(i9, "Delegated", "On Hold",   Ago(52), holdReason: "Waiting for hardware inventory audit completion.");
        addSh(i9, "On Hold",   "Delegated", Ago(50));
        addLog(i9, "StatusChange", "Delegated to Enterprise Architect for remediation roadmap.", Ago(90), SeedUserName);
        addLog(i9, "StatusChange", "On hold pending hardware inventory audit.", Ago(52), SeedUserName);
        addLog(i9, "StatusChange", "Resumed — inventory audit complete. Roadmap drafting in progress.", Ago(50), "Enterprise Architect");
        addLog(i9, "UserUpdate",   "Phase 1 dependency mapping 70% complete. Risk register being updated.", Ago(8), "Enterprise Architect");

        // ── Item 10: Sustainability Reporting Dashboard ───────────────────
        // Active | Medium | Unassigned | Age=18, Active=16, LastUpdate=4d, Yellow
        var i10 = make(Guid.Parse("a100000a-0000-0000-0000-00000000000a"),
            "Sustainability Reporting Dashboard",
            "Active", "Medium",
            createdAt: Ago(18),
            lastUpdateAt: Ago(4),
            description: "Executive dashboard for ESG metrics and sustainability KPIs.",
            sourceOrigin: "Corporate Strategy");

        addTisr(i10, "New",    Ago(18), Ago(16));   // 2 days non-active
        addTisr(i10, "Active", Ago(16), null);       // 16 days active

        addSh(i10, null,    "New",    Ago(18));
        addSh(i10, "New",   "Active", Ago(16));
        addLog(i10, "UserUpdate", "Design mockups approved. Dashboard build starting this sprint.", Ago(4), SeedUserName);

        // ── Item 11: New Distribution Center — Site Selection ─────────────
        // Waiting | High | Unassigned | Age=35, Active=20, HoldCycles=3, LastUpdate=7d, Orange
        var i11 = make(Guid.Parse("a100000b-0000-0000-0000-00000000000b"),
            "New Distribution Center — Site Selection",
            "Waiting", "High",
            createdAt: Ago(35),
            lastUpdateAt: Ago(7),
            description: "Site selection for Midwest distribution center expansion. Multiple hold cycles for approvals.",
            sourceOrigin: "Supply Chain");

        // 3 hold cycles + currently Waiting (non-active)
        addTisr(i11, "Active",  Ago(35), Ago(28)); // 7 days
        addTisr(i11, "On Hold", Ago(28), Ago(26)); // 2 days (hold 1)
        addTisr(i11, "Active",  Ago(26), Ago(20)); // 6 days
        addTisr(i11, "On Hold", Ago(20), Ago(18)); // 2 days (hold 2)
        addTisr(i11, "Active",  Ago(18), Ago(12)); // 6 days
        addTisr(i11, "On Hold", Ago(12), Ago(10)); // 2 days (hold 3)
        addTisr(i11, "Active",  Ago(10), Ago(9));  // 1 day
        addTisr(i11, "Waiting", Ago(9),  null);    // 9 days non-active

        addSh(i11, null,       "New",     Ago(35));
        addSh(i11, "New",      "Active",  Ago(35));
        addSh(i11, "Active",   "On Hold", Ago(28), holdReason: "Board approval for site budget pending next meeting.");
        addSh(i11, "On Hold",  "Active",  Ago(26));
        addSh(i11, "Active",   "On Hold", Ago(20), holdReason: "Legal review of site zoning requirements initiated.");
        addSh(i11, "On Hold",  "Active",  Ago(18));
        addSh(i11, "Active",   "On Hold", Ago(12), holdReason: "Site visit scheduling delayed due to inclement weather.");
        addSh(i11, "On Hold",  "Active",  Ago(10));
        addSh(i11, "Active",   "Waiting", Ago(9));
        addLog(i11, "UserUpdate", "Board approved site budget. Proceeding to site evaluation.", Ago(26), SeedUserName);
        addLog(i11, "UserUpdate", "Legal review complete. Zoning is not a barrier.", Ago(18), SeedUserName);
        addLog(i11, "UserUpdate", "Site visits completed for top 3 candidates. Awaiting scoring matrix.", Ago(7), SeedUserName);

        // ── Item 12: Annual IT Budget Review FY2026 ───────────────────────
        // Delegated | Low | VP of IT | Age=14, Active=14, LastUpdate=1d, Cadence=10 → Healthy
        var i12 = make(Guid.Parse("a100000c-0000-0000-0000-00000000000c"),
            "Annual IT Budget Review FY2026",
            "Delegated", "Low",
            assigneeName: "VP of IT",
            createdAt: Ago(14),
            lastUpdateAt: Ago(1),
            cadence: 10,
            delegatedAt: Ago(14),
            description: "Annual review of IT budget proposals for FY2026. Delegated to VP of IT for consolidation.",
            sourceOrigin: "IT Finance");

        addTisr(i12, "Delegated", Ago(14), null);
        addSh(i12, null,       "New",       Ago(14));
        addSh(i12, "New",      "Delegated", Ago(14));
        addLog(i12, "StatusChange", "Delegated to VP of IT for department consolidation.", Ago(14), SeedUserName);
        addLog(i12, "UserUpdate",   "Department budgets received from 6 of 8 teams. Consolidation 75% complete.", Ago(1), "VP of IT");

        // ── Item 13: Board Presentation — Q2 Strategy Update ─────────────
        // Completed | High | Unassigned | Age=18, Active=14, ClosureNote
        var i13 = make(Guid.Parse("a100000d-0000-0000-0000-00000000000d"),
            "Board Presentation — Q2 Strategy Update",
            "Completed", "High",
            createdAt: Ago(18),
            lastUpdateAt: Ago(5),
            closureNote: "Presented 4/2, well received by the Board. Action items assigned to respective owners.",
            description: "Prepare and deliver Q2 strategy update to the Board of Directors.",
            sourceOrigin: "Executive Office");

        addTisr(i13, "Active",    Ago(18), Ago(4)); // 14 days active
        addTisr(i13, "Completed", Ago(4),  null);   // 4 days in completed (non-active)

        addSh(i13, null,       "New",       Ago(18));
        addSh(i13, "New",      "Active",    Ago(18));
        addSh(i13, "Active",   "Completed", Ago(4));
        addLog(i13, "UserUpdate",  "Draft deck circulated to leadership team for review.", Ago(10), SeedUserName);
        addLog(i13, "UserUpdate",  "Final revisions incorporated. Deck ready for presentation.", Ago(5), SeedUserName);
        addLog(i13, "StatusChange", "Completed — presented 4/2. Well received by the Board.", Ago(4), SeedUserName);

        // ── Item 14: Vendor Security Assessment — TechSupply Inc. ─────────
        // Cancelled | Low | Unassigned | Age=35, Active=5, LastUpdate=30d
        var i14 = make(Guid.Parse("a100000e-0000-0000-0000-00000000000e"),
            "Vendor Security Assessment — TechSupply Inc.",
            "Cancelled", "Low",
            createdAt: Ago(35),
            lastUpdateAt: Ago(30),
            description: "Security assessment of TechSupply Inc. prior to contract renewal.",
            sourceOrigin: "Vendor Management");

        addTisr(i14, "Active",    Ago(35), Ago(30)); // 5 days active
        addTisr(i14, "Cancelled", Ago(30), null);    // cancelled, clock stopped

        addSh(i14, null,      "New",       Ago(35));
        addSh(i14, "New",     "Active",    Ago(35));
        addSh(i14, "Active",  "Cancelled", Ago(30));
        addLog(i14, "StatusChange", "Vendor relationship ended — contract not renewed. Assessment no longer required.", Ago(30), SeedUserName);

        // ── Item 15: Executive Offsite Logistics Review ───────────────────
        // Active | Medium | Unassigned | Age=7, Active=7, LastUpdate=1d, Green
        var i15 = make(Guid.Parse("a100000f-0000-0000-0000-00000000000f"),
            "Executive Offsite Logistics Review",
            "Active", "Medium",
            createdAt: Ago(7),
            lastUpdateAt: Ago(1),
            description: "Coordinate logistics for upcoming executive offsite planning session.",
            sourceOrigin: "Executive Office");

        addTisr(i15, "Active", Ago(7), null);
        addSh(i15, null,    "New",    Ago(7));
        addSh(i15, "New",   "Active", Ago(7));
        addLog(i15, "UserUpdate", "Venue confirmed. Travel arrangements in progress.", Ago(1), SeedUserName);

        // ── Persist all ──────────────────────────────────────────────────
        var all = new[]
        {
            i1, i2, i3, i4, i5, i6, i7, i8, i9, i10, i11, i12, i13, i14, i15
        };
        db.WorkItems.AddRange(all);
        await db.SaveChangesAsync();
    }

    // ── Builder helpers ───────────────────────────────────────────────────

    private static WorkItem make(
        Guid id, string title, string status, string priority,
        DateTimeOffset createdAt, DateTimeOffset lastUpdateAt,
        string? assigneeName = null, int? cadence = null,
        DateTimeOffset? delegatedAt = null, string? closureNote = null,
        string? description = null, string? sourceOrigin = null)
    {
        return new WorkItem
        {
            Id = id,
            Title = title,
            Status = status,
            Priority = priority,
            AssigneeName = assigneeName,
            ExpectedUpdateCadenceDays = cadence,
            CreatedAt = createdAt,
            LastModifiedAt = lastUpdateAt,
            LastUpdateLoggedAt = lastUpdateAt,
            DelegatedAt = delegatedAt,
            ClosureNote = closureNote,
            Description = description,
            SourceOrigin = sourceOrigin,
            CreatedByUserId = SeedUser,
            CreatedByDisplayName = SeedUserName,
        };
    }

    private static void addTisr(WorkItem item, string status,
        DateTimeOffset startedAt, DateTimeOffset? endedAt)
    {
        var r = new TimeInStatusRecord
        {
            WorkItemId = item.Id,
            Status = status,
            StartedAt = startedAt,
            EndedAt = endedAt,
        };
        if (endedAt.HasValue)
            r.DurationMinutes = (int)(endedAt.Value - startedAt).TotalMinutes;
        item.TimeInStatusRecords.Add(r);
    }

    private static void addSh(WorkItem item, string? from, string to,
        DateTimeOffset at, string? holdReason = null)
    {
        item.StatusHistories.Add(new StatusHistory
        {
            WorkItemId = item.Id,
            FromStatus = from,
            ToStatus = to,
            TransitionedAt = at,
            TransitionedByUserId = SeedUser,
            HoldReason = holdReason,
        });
    }

    private static void addLog(WorkItem item, string type, string text,
        DateTimeOffset at, string authorName)
    {
        item.UpdateLog.Add(new UpdateLogEntry
        {
            WorkItemId = item.Id,
            EntryType = type,
            EntryText = text,
            CreatedAt = at,
            AuthorUserId = SeedUser,
            AuthorDisplayName = authorName,
        });
    }
}

