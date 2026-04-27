import { describe, it, expect } from 'vitest';
import { hasRole } from '../../auth/swaAuth';
import type { AppUser } from '../../auth/swaAuth';

describe('swaAuth', () => {
  const adminUser: AppUser = {
    id: 'admin-1',
    name: 'HR Admin',
    email: 'admin@seaboardfoods.com',
    roles: ['HRAdmin'],
  };

  const managerUser: AppUser = {
    id: 'mgr-1',
    name: 'Manager',
    email: 'mgr@seaboardfoods.com',
    roles: ['Manager'],
  };

  const payrollUser: AppUser = {
    id: 'pay-1',
    name: 'Payroll',
    email: 'payroll@seaboardfoods.com',
    roles: ['Payroll'],
  };

  describe('hasRole', () => {
    it('returns true when user has matching role', () => {
      expect(hasRole(adminUser, 'HRAdmin')).toBe(true);
    });

    it('returns true when user has one of multiple roles', () => {
      expect(hasRole(managerUser, 'HRAdmin', 'Manager')).toBe(true);
    });

    it('returns false when user lacks required role', () => {
      expect(hasRole(managerUser, 'HRAdmin')).toBe(false);
    });

    it('returns false for null user', () => {
      expect(hasRole(null, 'HRAdmin')).toBe(false);
    });

    it('payroll user has Payroll role', () => {
      expect(hasRole(payrollUser, 'Payroll')).toBe(true);
    });

    it('payroll user does not have HRAdmin role', () => {
      expect(hasRole(payrollUser, 'HRAdmin')).toBe(false);
    });
  });
});
