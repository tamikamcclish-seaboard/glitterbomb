/**
 * Shared types for LegalLens backend
 * Mirrors the frontend models to keep the API contract in sync
 */
// ── Enums ──
export var RiskLevel;
(function (RiskLevel) {
    RiskLevel["Low"] = "low";
    RiskLevel["Medium"] = "medium";
    RiskLevel["High"] = "high";
    RiskLevel["Critical"] = "critical";
})(RiskLevel || (RiskLevel = {}));
export var ClauseCategory;
(function (ClauseCategory) {
    ClauseCategory["Definitions"] = "definitions";
    ClauseCategory["Scope"] = "scope";
    ClauseCategory["Commercial"] = "commercial";
    ClauseCategory["IntellectualProperty"] = "ip";
    ClauseCategory["Liability"] = "liability";
    ClauseCategory["Indemnification"] = "indemnification";
    ClauseCategory["Confidentiality"] = "confidentiality";
    ClauseCategory["DataPrivacy"] = "data-privacy";
    ClauseCategory["TermTermination"] = "term-termination";
    ClauseCategory["DisputeResolution"] = "dispute-resolution";
    ClauseCategory["Boilerplate"] = "boilerplate";
})(ClauseCategory || (ClauseCategory = {}));
export var RecommendedAction;
(function (RecommendedAction) {
    RecommendedAction["Accept"] = "accept";
    RecommendedAction["Review"] = "review";
    RecommendedAction["Escalate"] = "escalate";
    RecommendedAction["Reject"] = "reject";
})(RecommendedAction || (RecommendedAction = {}));
export var ContractType;
(function (ContractType) {
    ContractType["MSA"] = "msa";
    ContractType["NDA"] = "nda";
    ContractType["SaaS"] = "saas";
    ContractType["SOW"] = "sow";
    ContractType["Vendor"] = "vendor";
    ContractType["Employment"] = "employment";
    ContractType["Lease"] = "lease";
    ContractType["Other"] = "other";
})(ContractType || (ContractType = {}));
export var DealSide;
(function (DealSide) {
    DealSide["CustomerFacing"] = "customer-facing";
    DealSide["VendorFacing"] = "vendor-facing";
    DealSide["Bilateral"] = "bilateral";
})(DealSide || (DealSide = {}));
export var ApprovalLevel;
(function (ApprovalLevel) {
    ApprovalLevel["None"] = "none";
    ApprovalLevel["LegalLead"] = "legal-lead";
    ApprovalLevel["GC"] = "gc";
    ApprovalLevel["Executive"] = "executive";
})(ApprovalLevel || (ApprovalLevel = {}));
// ── Compare types ──
export var ChangeType;
(function (ChangeType) {
    ChangeType["Added"] = "added";
    ChangeType["Removed"] = "removed";
    ChangeType["Modified"] = "modified";
    ChangeType["Unchanged"] = "unchanged";
})(ChangeType || (ChangeType = {}));
export var RiskImpact;
(function (RiskImpact) {
    RiskImpact["Improved"] = "improved";
    RiskImpact["Neutral"] = "neutral";
    RiskImpact["Worsened"] = "worsened";
})(RiskImpact || (RiskImpact = {}));
//# sourceMappingURL=types.js.map