/**
 * @module @polaris-onboarding/shared
 * Shared type definitions used by both the API and web client.
 */

// --- Domains ---

export interface Domain {
  id: number;
  name: string;
  createdAt: string;
}

// --- Security Groups ---

export interface SecurityGroup {
  id: number;
  domainId: number;
  name: string;
  createdAt: string;
  approvers: Approver[];
}

export interface Approver {
  id: number;
  securityGroupId: number;
  email: string;
  createdAt: string;
}

export interface CreateSecurityGroupRequest {
  domainId: number;
  name: string;
}

export interface UpdateSecurityGroupRequest {
  name: string;
}

export interface AddApproverRequest {
  email: string;
}

// --- Onboarding Requests ---

export interface OnboardingRequest {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  locations: string | null;
  contractCompanyName: string | null;
  securityGroupId: number;
  securityGroupName: string;
  submittedAt: string;
  submittedBy: string;
  status: 'pending' | 'approved' | 'denied';
  approvalToken?: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
}

export interface ApprovalDetails {
  request: OnboardingRequest;
  securityGroupName: string;
  isAlreadyApproved: boolean;
}

export interface CreateOnboardingRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  locations?: string;
  contractCompanyName?: string;
  securityGroupId: number;
}

// --- API Response Types ---

export interface ApiError {
  code: string;
  message: string;
  traceId: string;
  details?: ApiErrorDetail[];
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  uptimeSeconds: number;
  timestamp: string;
  checks: {
    database: boolean;
  };
}

// --- Auth ---

export interface AuthUser {
  email: string;
  name: string;
  isAdmin: boolean;
}
