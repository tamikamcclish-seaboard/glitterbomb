using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.DataAccess.Mock;

/// <summary>
/// Phase 1 in-memory seed data for all 9 SPEC.md test scenarios.
/// Consumed by all Mock*Repository implementations as their backing store.
/// Changes to mutable copies in repositories do NOT modify these static lists.
/// </summary>
public static class SeedData
{
    // ── Origin IDs (SPEC.md F-O1) ────────────────────────────────────────────────
    private const string O_GUY = "360"; // Guymon, OK
    private const string O_STJ = "960"; // Saint Joseph, MO
    private const string O_SCY = "440"; // Sioux City, IA

    // ── Destination zones — Main lane (customers 10001–10005, 10008, 10009-x) ────
    private const string Z3_MAIN = "741";
    private const string Z2_MAIN = "74";
    private const string ST_MAIN = "KS";
    private const string RG_MAIN = "MW";

    // ── Destination zones — Fallback lane (customer 10007) ───────────────────────
    // Z3→Z3 lane ("500") has only 2 loads per origin — below MinimumLoadCount=3
    // Z3→Z2 lane ("50") qualifies: 2 customer loads + 4 market loads = 6 per origin
    private const string Z3_FALL = "500";
    private const string Z2_FALL = "50";
    private const string ST_FALL = "IA";
    private const string RG_FALL = "MW";

    // ── Support zone: different Z3, same Z2 as fallback — provides Z3→Z2 depth ──
    private const string Z3_SUPP = "501";

    // ── Miles per origin to each destination ─────────────────────────────────────
    private const double M_GUY_MAIN = 455.0;
    private const double M_STJ_MAIN = 310.0;
    private const double M_SCY_MAIN = 525.0;

    private const double M_GUY_FALL = 485.0;
    private const double M_STJ_FALL = 255.0;
    private const double M_SCY_FALL = 205.0;

    private const double M_GUY_SUPP = 490.0;
    private const double M_STJ_SUPP = 260.0;
    private const double M_SCY_SUPP = 208.0;

    // ════════════════════════════════════════════════════════════════════════════
    //  CUSTOMERS — 12 records (9 scenarios + 3 LUM-parent ship-tos)
    // ════════════════════════════════════════════════════════════════════════════

    public static readonly List<Customer> Customers = new()
    {
        // 10001 — FTL: avg weight ≥ 38,500 lbs → M = 0.00, SOC = $0.00
        new("10001",   "Acme Pork Company",            "Wichita",       "KS", "Direct",   null,     "741", "74", "KS", "MW"),
        // 10002 — LTL Low: avg weight < 5,000 lbs → M = 1.00
        new("10002",   "Blue Ridge Distribution",      "Salina",        "KS", "Direct",   null,     "741", "74", "KS", "MW"),
        // 10003 — LTL Mid: avg weight ~12,000 lbs → M = 0.40
        new("10003",   "Cranberry Foods LLC",          "Hutchinson",    "KS", "Direct",   null,     "741", "74", "KS", "MW"),
        // 10004 — LTL Upper: avg weight ~27,000 lbs → M = 0.15
        new("10004",   "Delta Fresh Inc.",             "Liberal",       "KS", "Direct",   null,     "741", "74", "KS", "MW"),
        // 10005 — Accessorial: Detention + Unloading charges; no LUM
        new("10005",   "Eagle Valley Meats",           "Dodge City",    "KS", "Direct",   null,     "741", "74", "KS", "MW"),
        // 10006 — No History: customer exists, zero shipment records
        new("10006",   "Fairview Foods LLC",           "Garden City",   "KS", "Direct",   null,     "741", "74", "KS", "MW"),
        // 10007 — Lane Fallback: < 3 loads at Z3→Z3 "500"; qualifies at Z3→Z2 "50"
        new("10007",   "Greenfield Grocery Co.",       "Ames",          "IA", "Direct",   null,     "500", "50", "IA", "MW"),
        // 10008 — LUM Ship-To: Ship-To level on LUM list; LUM + Detention charges
        new("10008",   "Harbor Distribution Inc.",     "Topeka",        "KS", "Direct",   null,     "741", "74", "KS", "MW"),
        // 10009-P — LUM Parent: Parent level; ship-tos = 10009-A, 10009-B, 10009-C
        new("10009-P", "Island Foods Group",           "Overland Park", "KS", "National", null,     "741", "74", "KS", "MW"),
        new("10009-A", "Island Foods - Omaha",         "Omaha",         "NE", "National", "10009-P","741", "74", "KS", "MW"),
        new("10009-B", "Island Foods - Denver",        "Denver",        "CO", "National", "10009-P","741", "74", "KS", "MW"),
        new("10009-C", "Island Foods - Des Moines",    "Des Moines",    "IA", "National", "10009-P","741", "74", "KS", "MW"),
    };

    // ════════════════════════════════════════════════════════════════════════════
    //  CUSTOMER LANE LOAD MAPPING
    //  CustomerNumber → LoadIds representing that customer's own shipments.
    //  Used by MockCustomerRepository.GetLaneHistoryAsync.
    //  10006 has no entry (no lane history).
    //  Market support loads (MKT-*) are NOT in this dictionary.
    // ════════════════════════════════════════════════════════════════════════════

    public static readonly Dictionary<string, List<string>> CustomerLaneLoadIds =
        BuildCustomerLaneLoadIds();

    // ════════════════════════════════════════════════════════════════════════════
    //  LANE HISTORY — flat list consumed by MockLaneRepository.GetByOriginAsync
    //  Includes all customer loads + Z3→Z2 market/support loads for 10007 lane.
    //  Total: ~126 records across all three origins.
    //
    //  Lane RPM note: loads with weight < 30,000 lbs (LTL customers 10002/10003/10004)
    //  are filtered out by the rate service (F15), so the high-weight loads from
    //  10001, 10005, 10008, 10009-x provide valid RPM data for all main-lane customers.
    // ════════════════════════════════════════════════════════════════════════════

    public static readonly List<LaneHistory> LaneHistory = BuildLaneHistory();

    // ════════════════════════════════════════════════════════════════════════════
    //  ACCESSORIAL CHARGES
    //  10005 — Detention + Unloading only (8 each)
    //  10008 — LUM + Detention (6 LUM, 5 Detention)
    //  10009-P — LUM charges under Parent (8); AccService distributes to ship-tos
    // ════════════════════════════════════════════════════════════════════════════

    public static readonly List<AccessorialCharge> AccessorialCharges =
        BuildAccessorialCharges();

    // ════════════════════════════════════════════════════════════════════════════
    //  MODEL SETTINGS — 11 defaults (SPEC.md F26)
    // ════════════════════════════════════════════════════════════════════════════

    public static readonly List<ModelSetting> ModelSettings = new()
    {
        Setting("FscRatePerMile",             "0.479"),
        Setting("MarketAdjustmentFactor",     "0.167"),
        Setting("FullTlWeightMinStandard",    "38500"),
        Setting("FullTlWeightMinFpPlant",     "41000"),
        Setting("MinWeightForTlAggregation",  "30000"),
        Setting("StdDevLimitDefault",         "2.5"),
        Setting("StdDevLimitCustomerHistory", "1.0"),
        Setting("MinimumLoadCount",           "3"),
        Setting("LaneDataWindowMonths",       "3"),
        Setting("CustomerDataWindowMonths",   "13"),
        Setting("CustomerHistoryIntervals",   "13,26,39,52"),
    };

    // ════════════════════════════════════════════════════════════════════════════
    //  MODEL RUN HISTORY — 2 completed runs within the past week
    // ════════════════════════════════════════════════════════════════════════════

    public static readonly List<ModelRunHistory> ModelRunHistory = new()
    {
        new(
            RunId:           "run-20260408-0001",
            TriggeredBy:     "Scheduled",
            StartedAt:       DateTime.UtcNow.AddDays(-7),
            CompletedAt:     DateTime.UtcNow.AddDays(-7).AddSeconds(118),
            Status:          ModelRunStatus.Complete,
            DurationSeconds: 118),
        new(
            RunId:           "run-20260412-0001",
            TriggeredBy:     "reece.althoff@seaboardfoods.com",
            StartedAt:       DateTime.UtcNow.AddDays(-3),
            CompletedAt:     DateTime.UtcNow.AddDays(-3).AddSeconds(94),
            Status:          ModelRunStatus.Complete,
            DurationSeconds: 94),
    };

    // ════════════════════════════════════════════════════════════════════════════
    //  MODEL RUN RESULTS — 3 origins × 10 qualifying customers × 2 runs = 60 rows
    //  Rates stored as $/lb (internal representation; UI multiplies ×100 for $/CWT)
    //  Approximate values — actual computed rates are produced by the rate service.
    // ════════════════════════════════════════════════════════════════════════════

    public static readonly List<ModelRunResult> ModelRunResults = BuildModelRunResults();

    // ════════════════════════════════════════════════════════════════════════════
    //  LUMPER CUSTOMERS
    //  10008 — Ship-To level (LUM charges recorded under 10008 itself)
    //  10009-P — Parent level (LUM charges recorded under parent; distributed to ship-tos)
    // ════════════════════════════════════════════════════════════════════════════

    public static readonly List<LumperCustomer> LumperCustomers = new()
    {
        new("10008",   LumperLevel.ShipTo, "admin@seaboardfoods.com",
            new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc)),
        new("10009-P", LumperLevel.Parent, "admin@seaboardfoods.com",
            new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc)),
    };

    // ════════════════════════════════════════════════════════════════════════════
    //  SCHEDULE CONFIG — auto-run Sunday 4:00 AM CT (CRON "0 4 * * 0")
    // ════════════════════════════════════════════════════════════════════════════

    public static readonly ScheduleConfig ScheduleConfig = new(
        Id:             "1",
        CronExpression: "0 4 * * 0",
        AutoRunEnabled: true,
        TimeZone:       "America/Chicago",
        LastUpdatedBy:  "system",
        LastUpdatedAt:  new DateTime(2026, 4, 1, 0, 0, 0, DateTimeKind.Utc));

    // ════════════════════════════════════════════════════════════════════════════
    //  BUILDER HELPERS
    // ════════════════════════════════════════════════════════════════════════════

    private static ModelSetting Setting(string key, string value) =>
        new(key, value, "system", new DateTime(2026, 4, 1, 0, 0, 0, DateTimeKind.Utc));

    private static LaneHistory Load(
        string id, string origin,
        string dZ3, string dZ2, string dSt, string dRg,
        double miles, double cost, double weight, int daysAgo) =>
        new(id, origin, dZ3, dZ2, dSt, dRg, miles, cost, weight,
            DateTime.UtcNow.Date.AddDays(-daysAgo));

    private static AccessorialCharge Charge(
        string id, string custNum, string type,
        double amount, double weight, int daysAgo) =>
        new(id, custNum, type, amount, weight, DateTime.UtcNow.Date.AddDays(-daysAgo));

    // ── Customer → LoadId mapping ─────────────────────────────────────────────

    private static Dictionary<string, List<string>> BuildCustomerLaneLoadIds() => new()
    {
        // 4 loads × 3 origins = 12 per customer
        ["10001"] = new() {
            "10001-360-01","10001-360-02","10001-360-03","10001-360-04",
            "10001-960-01","10001-960-02","10001-960-03","10001-960-04",
            "10001-440-01","10001-440-02","10001-440-03","10001-440-04",
        },
        ["10002"] = new() {
            "10002-360-01","10002-360-02","10002-360-03","10002-360-04",
            "10002-960-01","10002-960-02","10002-960-03","10002-960-04",
            "10002-440-01","10002-440-02","10002-440-03","10002-440-04",
        },
        ["10003"] = new() {
            "10003-360-01","10003-360-02","10003-360-03","10003-360-04",
            "10003-960-01","10003-960-02","10003-960-03","10003-960-04",
            "10003-440-01","10003-440-02","10003-440-03","10003-440-04",
        },
        ["10004"] = new() {
            "10004-360-01","10004-360-02","10004-360-03","10004-360-04",
            "10004-960-01","10004-960-02","10004-960-03","10004-960-04",
            "10004-440-01","10004-440-02","10004-440-03","10004-440-04",
        },
        ["10005"] = new() {
            "10005-360-01","10005-360-02","10005-360-03","10005-360-04",
            "10005-960-01","10005-960-02","10005-960-03","10005-960-04",
            "10005-440-01","10005-440-02","10005-440-03","10005-440-04",
        },
        // 10006 — no entry; GetLaneHistoryAsync returns empty for this customer
        // 10007 — only 2 loads per origin at Z3→Z3 "500" (triggers fallback)
        ["10007"] = new() {
            "10007-360-01","10007-360-02",
            "10007-960-01","10007-960-02",
            "10007-440-01","10007-440-02",
        },
        ["10008"] = new() {
            "10008-360-01","10008-360-02","10008-360-03","10008-360-04",
            "10008-960-01","10008-960-02","10008-960-03","10008-960-04",
            "10008-440-01","10008-440-02","10008-440-03","10008-440-04",
        },
        ["10009-A"] = new() {
            "10009A-360-01","10009A-360-02","10009A-360-03","10009A-360-04",
            "10009A-960-01","10009A-960-02","10009A-960-03","10009A-960-04",
            "10009A-440-01","10009A-440-02","10009A-440-03","10009A-440-04",
        },
        ["10009-B"] = new() {
            "10009B-360-01","10009B-360-02","10009B-360-03","10009B-360-04",
            "10009B-960-01","10009B-960-02","10009B-960-03","10009B-960-04",
            "10009B-440-01","10009B-440-02","10009B-440-03","10009B-440-04",
        },
        ["10009-C"] = new() {
            "10009C-360-01","10009C-360-02","10009C-360-03","10009C-360-04",
            "10009C-960-01","10009C-960-02","10009C-960-03","10009C-960-04",
            "10009C-440-01","10009C-440-02","10009C-440-03","10009C-440-04",
        },
    };

    // ── Lane history builder ──────────────────────────────────────────────────

    private static List<LaneHistory> BuildLaneHistory()
    {
        // Ship-date spread (days ago) keeps loads inside the 3-month lane data window
        int[] d4 = { 5, 22, 45, 68 };   // 4 loads — ~2-month spread
        int[] d2 = { 8, 35 };            // 2 loads — fallback Z3→Z3 scenario
        int[] dm = { 12, 28, 52, 75 };   // market support loads for 10007 Z3→Z2

        return new List<LaneHistory>
        {
            // ── 10001 FTL: weight ~42,000 lbs ─────────────────────────────────
            Load("10001-360-01",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1352.0, 41800.0, d4[0]),
            Load("10001-360-02",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1374.0, 42000.0, d4[1]),
            Load("10001-360-03",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1362.0, 41500.0, d4[2]),
            Load("10001-360-04",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1389.0, 42200.0, d4[3]),
            Load("10001-960-01",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  921.0, 41800.0, d4[0]),
            Load("10001-960-02",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  938.0, 42000.0, d4[1]),
            Load("10001-960-03",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  912.0, 41500.0, d4[2]),
            Load("10001-960-04",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  944.0, 42200.0, d4[3]),
            Load("10001-440-01",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1558.0, 41800.0, d4[0]),
            Load("10001-440-02",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1582.0, 42000.0, d4[1]),
            Load("10001-440-03",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1567.0, 41500.0, d4[2]),
            Load("10001-440-04",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1595.0, 42200.0, d4[3]),

            // ── 10002 LTL Low: weight ~3,000 lbs (below 30K — excluded from RPM by service)
            Load("10002-360-01",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1358.0,  2900.0, d4[0]),
            Load("10002-360-02",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1371.0,  3100.0, d4[1]),
            Load("10002-360-03",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1343.0,  2800.0, d4[2]),
            Load("10002-360-04",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1381.0,  3200.0, d4[3]),
            Load("10002-960-01",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  916.0,  2900.0, d4[0]),
            Load("10002-960-02",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  932.0,  3100.0, d4[1]),
            Load("10002-960-03",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  908.0,  2800.0, d4[2]),
            Load("10002-960-04",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  947.0,  3200.0, d4[3]),
            Load("10002-440-01",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1554.0,  2900.0, d4[0]),
            Load("10002-440-02",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1579.0,  3100.0, d4[1]),
            Load("10002-440-03",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1561.0,  2800.0, d4[2]),
            Load("10002-440-04",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1599.0,  3200.0, d4[3]),

            // ── 10003 LTL Mid: weight ~12,000 lbs ────────────────────────────
            Load("10003-360-01",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1355.0, 11800.0, d4[0]),
            Load("10003-360-02",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1368.0, 12100.0, d4[1]),
            Load("10003-360-03",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1347.0, 12300.0, d4[2]),
            Load("10003-360-04",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1384.0, 11900.0, d4[3]),
            Load("10003-960-01",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  918.0, 11800.0, d4[0]),
            Load("10003-960-02",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  935.0, 12100.0, d4[1]),
            Load("10003-960-03",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  905.0, 12300.0, d4[2]),
            Load("10003-960-04",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  943.0, 11900.0, d4[3]),
            Load("10003-440-01",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1562.0, 11800.0, d4[0]),
            Load("10003-440-02",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1586.0, 12100.0, d4[1]),
            Load("10003-440-03",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1571.0, 12300.0, d4[2]),
            Load("10003-440-04",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1602.0, 11900.0, d4[3]),

            // ── 10004 LTL Upper: weight ~27,000 lbs ──────────────────────────
            Load("10004-360-01",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1359.0, 26500.0, d4[0]),
            Load("10004-360-02",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1376.0, 27200.0, d4[1]),
            Load("10004-360-03",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1348.0, 27000.0, d4[2]),
            Load("10004-360-04",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1392.0, 26800.0, d4[3]),
            Load("10004-960-01",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  923.0, 26500.0, d4[0]),
            Load("10004-960-02",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  940.0, 27200.0, d4[1]),
            Load("10004-960-03",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  907.0, 27000.0, d4[2]),
            Load("10004-960-04",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  946.0, 26800.0, d4[3]),
            Load("10004-440-01",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1559.0, 26500.0, d4[0]),
            Load("10004-440-02",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1585.0, 27200.0, d4[1]),
            Load("10004-440-03",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1567.0, 27000.0, d4[2]),
            Load("10004-440-04",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1598.0, 26800.0, d4[3]),

            // ── 10005 Accessorial: weight ~38,500 lbs ────────────────────────
            Load("10005-360-01",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1354.0, 38400.0, d4[0]),
            Load("10005-360-02",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1373.0, 38600.0, d4[1]),
            Load("10005-360-03",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1344.0, 38200.0, d4[2]),
            Load("10005-360-04",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1388.0, 38700.0, d4[3]),
            Load("10005-960-01",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  919.0, 38400.0, d4[0]),
            Load("10005-960-02",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  937.0, 38600.0, d4[1]),
            Load("10005-960-03",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  906.0, 38200.0, d4[2]),
            Load("10005-960-04",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  944.0, 38700.0, d4[3]),
            Load("10005-440-01",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1557.0, 38400.0, d4[0]),
            Load("10005-440-02",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1584.0, 38600.0, d4[1]),
            Load("10005-440-03",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1565.0, 38200.0, d4[2]),
            Load("10005-440-04",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1600.0, 38700.0, d4[3]),

            // ── 10007 Lane Fallback: 2 loads per origin at Z3→Z3 "500" ───────
            // Service sees 2 < MinimumLoadCount=3 at Z3→Z3 → falls back to Z3→Z2
            Load("10007-360-01",O_GUY,Z3_FALL,Z2_FALL,ST_FALL,RG_FALL,M_GUY_FALL, 1435.0, 38200.0, d2[0]),
            Load("10007-360-02",O_GUY,Z3_FALL,Z2_FALL,ST_FALL,RG_FALL,M_GUY_FALL, 1459.0, 38600.0, d2[1]),
            Load("10007-960-01",O_STJ,Z3_FALL,Z2_FALL,ST_FALL,RG_FALL,M_STJ_FALL,  750.0, 38200.0, d2[0]),
            Load("10007-960-02",O_STJ,Z3_FALL,Z2_FALL,ST_FALL,RG_FALL,M_STJ_FALL,  770.0, 38600.0, d2[1]),
            Load("10007-440-01",O_SCY,Z3_FALL,Z2_FALL,ST_FALL,RG_FALL,M_SCY_FALL,  608.0, 38200.0, d2[0]),
            Load("10007-440-02",O_SCY,Z3_FALL,Z2_FALL,ST_FALL,RG_FALL,M_SCY_FALL,  621.0, 38600.0, d2[1]),

            // ── Z3→Z2 market support loads for 10007 lane (Z3="501", Z2="50") ─
            // 4 per origin → Z3→Z2 has 2+4=6 qualifying loads per origin (≥ min 3)
            // Not in CustomerLaneLoadIds — purely for lane depth in ILaneRepository
            Load("MKT-360-501-01",O_GUY,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_GUY_SUPP, 1443.0, 39000.0, dm[0]),
            Load("MKT-360-501-02",O_GUY,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_GUY_SUPP, 1469.0, 38500.0, dm[1]),
            Load("MKT-360-501-03",O_GUY,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_GUY_SUPP, 1452.0, 40000.0, dm[2]),
            Load("MKT-360-501-04",O_GUY,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_GUY_SUPP, 1476.0, 38800.0, dm[3]),
            Load("MKT-960-501-01",O_STJ,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_STJ_SUPP,  759.0, 39000.0, dm[0]),
            Load("MKT-960-501-02",O_STJ,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_STJ_SUPP,  780.0, 38500.0, dm[1]),
            Load("MKT-960-501-03",O_STJ,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_STJ_SUPP,  763.0, 40000.0, dm[2]),
            Load("MKT-960-501-04",O_STJ,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_STJ_SUPP,  785.0, 38800.0, dm[3]),
            Load("MKT-440-501-01",O_SCY,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_SCY_SUPP,  615.0, 39000.0, dm[0]),
            Load("MKT-440-501-02",O_SCY,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_SCY_SUPP,  628.0, 38500.0, dm[1]),
            Load("MKT-440-501-03",O_SCY,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_SCY_SUPP,  619.0, 40000.0, dm[2]),
            Load("MKT-440-501-04",O_SCY,Z3_SUPP,Z2_FALL,ST_FALL,RG_FALL,M_SCY_SUPP,  633.0, 38800.0, dm[3]),

            // ── 10008 LUM Ship-To: weight ~38,500 lbs ────────────────────────
            Load("10008-360-01",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1351.0, 38300.0, d4[0]),
            Load("10008-360-02",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1369.0, 38500.0, d4[1]),
            Load("10008-360-03",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1344.0, 38700.0, d4[2]),
            Load("10008-360-04",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1386.0, 38100.0, d4[3]),
            Load("10008-960-01",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  916.0, 38300.0, d4[0]),
            Load("10008-960-02",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  934.0, 38500.0, d4[1]),
            Load("10008-960-03",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  904.0, 38700.0, d4[2]),
            Load("10008-960-04",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  942.0, 38100.0, d4[3]),
            Load("10008-440-01",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1553.0, 38300.0, d4[0]),
            Load("10008-440-02",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1580.0, 38500.0, d4[1]),
            Load("10008-440-03",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1563.0, 38700.0, d4[2]),
            Load("10008-440-04",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1596.0, 38100.0, d4[3]),

            // ── 10009-A LUM Parent ship-to A: weight ~34,600–35,200 lbs ──────
            Load("10009A-360-01",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1349.0, 34800.0, d4[0]),
            Load("10009A-360-02",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1367.0, 35200.0, d4[1]),
            Load("10009A-360-03",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1341.0, 35000.0, d4[2]),
            Load("10009A-360-04",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1381.0, 34600.0, d4[3]),
            Load("10009A-960-01",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  913.0, 34800.0, d4[0]),
            Load("10009A-960-02",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  931.0, 35200.0, d4[1]),
            Load("10009A-960-03",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  902.0, 35000.0, d4[2]),
            Load("10009A-960-04",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  939.0, 34600.0, d4[3]),
            Load("10009A-440-01",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1551.0, 34800.0, d4[0]),
            Load("10009A-440-02",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1578.0, 35200.0, d4[1]),
            Load("10009A-440-03",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1561.0, 35000.0, d4[2]),
            Load("10009A-440-04",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1591.0, 34600.0, d4[3]),

            // ── 10009-B LUM Parent ship-to B: weight ~33,500–34,200 lbs ──────
            Load("10009B-360-01",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1347.0, 33500.0, d4[0]),
            Load("10009B-360-02",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1365.0, 34000.0, d4[1]),
            Load("10009B-360-03",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1339.0, 33800.0, d4[2]),
            Load("10009B-360-04",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1377.0, 34200.0, d4[3]),
            Load("10009B-960-01",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  911.0, 33500.0, d4[0]),
            Load("10009B-960-02",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  929.0, 34000.0, d4[1]),
            Load("10009B-960-03",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  900.0, 33800.0, d4[2]),
            Load("10009B-960-04",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  937.0, 34200.0, d4[3]),
            Load("10009B-440-01",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1548.0, 33500.0, d4[0]),
            Load("10009B-440-02",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1575.0, 34000.0, d4[1]),
            Load("10009B-440-03",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1558.0, 33800.0, d4[2]),
            Load("10009B-440-04",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1587.0, 34200.0, d4[3]),

            // ── 10009-C LUM Parent ship-to C: weight ~35,500–36,200 lbs ──────
            Load("10009C-360-01",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1350.0, 36000.0, d4[0]),
            Load("10009C-360-02",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1368.0, 35500.0, d4[1]),
            Load("10009C-360-03",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1343.0, 36200.0, d4[2]),
            Load("10009C-360-04",O_GUY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_GUY_MAIN, 1383.0, 35800.0, d4[3]),
            Load("10009C-960-01",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  914.0, 36000.0, d4[0]),
            Load("10009C-960-02",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  932.0, 35500.0, d4[1]),
            Load("10009C-960-03",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  903.0, 36200.0, d4[2]),
            Load("10009C-960-04",O_STJ,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_STJ_MAIN,  941.0, 35800.0, d4[3]),
            Load("10009C-440-01",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1552.0, 36000.0, d4[0]),
            Load("10009C-440-02",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1580.0, 35500.0, d4[1]),
            Load("10009C-440-03",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1562.0, 36200.0, d4[2]),
            Load("10009C-440-04",O_SCY,Z3_MAIN,Z2_MAIN,ST_MAIN,RG_MAIN,M_SCY_MAIN, 1593.0, 35800.0, d4[3]),
        };
    }

    // ── Accessorial charges builder ────────────────────────────────────────────

    private static List<AccessorialCharge> BuildAccessorialCharges() => new()
    {
        // ── 10005: 8 Detention + 8 Unloading charges (spread over ~9 months) ─
        Charge("ACC-10005-DET-01","10005","Detention",  75.0, 38400.0,  15),
        Charge("ACC-10005-DET-02","10005","Detention", 100.0, 38600.0,  45),
        Charge("ACC-10005-DET-03","10005","Detention",  50.0, 38200.0,  75),
        Charge("ACC-10005-DET-04","10005","Detention", 125.0, 38700.0, 105),
        Charge("ACC-10005-DET-05","10005","Detention",  90.0, 38400.0, 135),
        Charge("ACC-10005-DET-06","10005","Detention",  60.0, 38600.0, 175),
        Charge("ACC-10005-DET-07","10005","Detention", 110.0, 38200.0, 215),
        Charge("ACC-10005-DET-08","10005","Detention",  85.0, 38700.0, 270),
        Charge("ACC-10005-UNL-01","10005","Unloading", 120.0, 38400.0,  20),
        Charge("ACC-10005-UNL-02","10005","Unloading", 180.0, 38600.0,  50),
        Charge("ACC-10005-UNL-03","10005","Unloading",  95.0, 38200.0,  80),
        Charge("ACC-10005-UNL-04","10005","Unloading", 165.0, 38700.0, 110),
        Charge("ACC-10005-UNL-05","10005","Unloading", 140.0, 38400.0, 145),
        Charge("ACC-10005-UNL-06","10005","Unloading",  90.0, 38600.0, 185),
        Charge("ACC-10005-UNL-07","10005","Unloading", 200.0, 38200.0, 225),
        Charge("ACC-10005-UNL-08","10005","Unloading",  75.0, 38700.0, 280),

        // ── 10008: 6 LUM + 5 Detention charges (Ship-To level) ───────────────
        Charge("ACC-10008-LUM-01","10008","LUM",       250.0, 38300.0,  18),
        Charge("ACC-10008-LUM-02","10008","LUM",       300.0, 38500.0,  55),
        Charge("ACC-10008-LUM-03","10008","LUM",       375.0, 38700.0,  90),
        Charge("ACC-10008-LUM-04","10008","LUM",       280.0, 38300.0, 130),
        Charge("ACC-10008-LUM-05","10008","LUM",       350.0, 38500.0, 175),
        Charge("ACC-10008-LUM-06","10008","LUM",       225.0, 38700.0, 225),
        Charge("ACC-10008-DET-01","10008","Detention",  80.0, 38300.0,  30),
        Charge("ACC-10008-DET-02","10008","Detention",  65.0, 38500.0,  72),
        Charge("ACC-10008-DET-03","10008","Detention",  95.0, 38700.0, 112),
        Charge("ACC-10008-DET-04","10008","Detention",  55.0, 38300.0, 160),
        Charge("ACC-10008-DET-05","10008","Detention",  70.0, 38500.0, 200),

        // ── 10009-P: 8 LUM charges under parent (AccService allocates to ship-tos)
        // LUM rate = $2,680 total / Σ(all ship-to weights) spread equally per weight
        Charge("ACC-10009P-LUM-01","10009-P","LUM", 300.0, 35000.0,  25),
        Charge("ACC-10009P-LUM-02","10009-P","LUM", 400.0, 34000.0,  60),
        Charge("ACC-10009P-LUM-03","10009-P","LUM", 275.0, 36000.0, 100),
        Charge("ACC-10009P-LUM-04","10009-P","LUM", 350.0, 35000.0, 140),
        Charge("ACC-10009P-LUM-05","10009-P","LUM", 325.0, 34000.0, 185),
        Charge("ACC-10009P-LUM-06","10009-P","LUM", 380.0, 36000.0, 230),
        Charge("ACC-10009P-LUM-07","10009-P","LUM", 290.0, 35000.0, 275),
        Charge("ACC-10009P-LUM-08","10009-P","LUM", 360.0, 34000.0, 315),
    };

    // ── Model run results builder ──────────────────────────────────────────────
    // Rates are in $/lb (internal). UI displays $/CWT = rate × 100.
    // Approximate values computed from seed lane data + model settings defaults.
    //
    // Baseline lane RPM ≈ $3.00/mi (raw) × 1.167 MAF = $3.50/mi effective
    // Origin 360 (455 mi): LH ≈ $0.0414/lb  FSC ≈ $0.0057/lb
    // Origin 960 (310 mi): LH ≈ $0.0282/lb  FSC ≈ $0.0039/lb
    // Origin 440 (525 mi): LH ≈ $0.0477/lb  FSC ≈ $0.0065/lb

    private static List<ModelRunResult> BuildModelRunResults()
    {
        var results = new List<ModelRunResult>();
        var seq = 1;

        void AddRow(string runId, string cust, string origin, double rate) =>
            results.Add(new($"res-{seq++:000}", runId, cust, origin, rate));

        foreach (var runId in new[] { "run-20260408-0001", "run-20260412-0001" })
        {
            // 10001 — FTL, M=0.00, ACC=$0, SOC=$0
            AddRow(runId, "10001", O_GUY, 0.04702);
            AddRow(runId, "10001", O_STJ, 0.03204);
            AddRow(runId, "10001", O_SCY, 0.05427);

            // 10002 — LTL Low, M=1.00, SOC=$88.50/3000=$0.02950
            // Total=(LH×2.0)+FSC+SOC
            AddRow(runId, "10002", O_GUY, 0.11788);
            AddRow(runId, "10002", O_STJ, 0.09122);
            AddRow(runId, "10002", O_SCY, 0.13151);

            // 10003 — LTL Mid, M=0.40, SOC=$86.75/12000=$0.00723
            // Total=(LH×1.40)+FSC+SOC
            AddRow(runId, "10003", O_GUY, 0.07079);
            AddRow(runId, "10003", O_STJ, 0.05054);
            AddRow(runId, "10003", O_SCY, 0.08060);

            // 10004 — LTL Upper, M=0.15, SOC=$42.50/27000=$0.00157
            // Total=(LH×1.15)+FSC+SOC
            AddRow(runId, "10004", O_GUY, 0.05479);
            AddRow(runId, "10004", O_STJ, 0.03784);
            AddRow(runId, "10004", O_SCY, 0.06300);

            // 10005 — ACC, M=0.00, ACC≈$1760/461700=$0.00381, SOC=$0
            // Total=LH+FSC+ACC
            AddRow(runId, "10005", O_GUY, 0.05083);
            AddRow(runId, "10005", O_STJ, 0.03585);
            AddRow(runId, "10005", O_SCY, 0.05808);

            // 10007 — Lane Fallback (Z3→Z2 used), M=0.00, ACC=$0, SOC=$0
            // RPM computed from 6 loads per origin in Z3→Z2 lane
            AddRow(runId, "10007", O_GUY, 0.04982);
            AddRow(runId, "10007", O_STJ, 0.02612);
            AddRow(runId, "10007", O_SCY, 0.02115);

            // 10008 — LUM Ship-To, M=0.00, ACC≈$2145/461150=$0.00465, SOC=$0
            AddRow(runId, "10008", O_GUY, 0.05167);
            AddRow(runId, "10008", O_STJ, 0.03669);
            AddRow(runId, "10008", O_SCY, 0.05892);

            // 10009-A — avg wt ~34,900, M=0.10, LUM ACC≈$0.00213, SOC=$25.50/34900=$0.00073
            // Total=(LH×1.10)+FSC+ACC+SOC
            AddRow(runId, "10009-A", O_GUY, 0.05402);
            AddRow(runId, "10009-A", O_STJ, 0.03772);
            AddRow(runId, "10009-A", O_SCY, 0.06190);

            // 10009-B — avg wt ~33,875, M=0.10, LUM ACC≈$0.00213, SOC=$25.50/33875=$0.00075
            AddRow(runId, "10009-B", O_GUY, 0.05404);
            AddRow(runId, "10009-B", O_STJ, 0.03774);
            AddRow(runId, "10009-B", O_SCY, 0.06192);

            // 10009-C — avg wt ~35,875, M=0.05, LUM ACC≈$0.00213, SOC=$8.50/35875=$0.00024
            // Total=(LH×1.05)+FSC+ACC+SOC
            AddRow(runId, "10009-C", O_GUY, 0.05146);
            AddRow(runId, "10009-C", O_STJ, 0.03582);
            AddRow(runId, "10009-C", O_SCY, 0.05903);
        }

        return results;
    }
}
