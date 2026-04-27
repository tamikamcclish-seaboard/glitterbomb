import { useState, useEffect, useCallback } from 'react';
import type {
  SecurityGroup,
  CreateOnboardingRequest,
  Domain,
} from '@polaris-onboarding/shared';
import {
  submitOnboardingRequest,
  getSecurityGroups,
  getLocations,
  getDomains,
} from '../../services/api.service';

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  locations: string[];
  contractCompanyName: string;
  domainId: string;
  securityGroupId: string;
}

const EMPTY_FORM: FormData = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  locations: [],
  contractCompanyName: '',
  domainId: '',
  securityGroupId: '',
};

interface FormErrors {
  [key: string]: string;
}

export function useOnboardingForm() {
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [securityGroups, setSecurityGroups] = useState<SecurityGroup[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [availableLocations, setAvailableLocations] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    getSecurityGroups()
      .then(setSecurityGroups)
      .catch((err) => console.error('Failed to load security groups:', err));
    getDomains()
      .then(setDomains)
      .catch((err) => console.error('Failed to load domains:', err));
    getLocations()
      .then((locs) => setAvailableLocations(locs.map((l) => l.name)))
      .catch((err) => console.error('Failed to load locations:', err));
  }, []);

  const updateField = useCallback(
    (field: keyof FormData, value: string) => {
      setFormData((prev) => {
        const updated = { ...prev, [field]: value };
        // Reset security group when domain changes
        if (field === 'domainId') {
          updated.securityGroupId = '';
        }
        return updated;
      });
      // Clear field error on change
      if (errors[field]) {
        setErrors((prev) => {
          const next = { ...prev };
          delete next[field];
          return next;
        });
      }
      setSubmitError(null);
    },
    [errors]
  );

  const updateLocations = useCallback((newLocations: string[]) => {
    setFormData((prev) => ({ ...prev, locations: newLocations }));
  }, []);

  const validate = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.firstName.trim())
      newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim())
      newErrors.lastName = 'Last name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Must be a valid email address';
    }
    if (!formData.phone.trim())
      newErrors.phone = 'Phone number is required';
    if (!formData.domainId)
      newErrors.domainId = 'Domain is required';
    if (!formData.securityGroupId)
      newErrors.securityGroupId = 'Security group is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleSubmit = useCallback(async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);
    setShowSuccess(false);

    try {
      const locationsJoined = formData.locations
        .map((l) => l.trim())
        .filter(Boolean)
        .join('\n');

      const request: CreateOnboardingRequest = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        locations: locationsJoined || undefined,
        contractCompanyName: formData.contractCompanyName.trim() || undefined,
        securityGroupId: parseInt(formData.securityGroupId, 10),
      };

      await submitOnboardingRequest(request);
      setFormData(EMPTY_FORM);
      setShowSuccess(true);

      // Auto-hide success after 5 seconds
      setTimeout(() => setShowSuccess(false), 5000);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'An error occurred'
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, validate]);

  const filteredSecurityGroups = formData.domainId
    ? securityGroups.filter((g) => g.domainId === Number(formData.domainId))
    : [];

  return {
    formData,
    errors,
    domains,
    securityGroups: filteredSecurityGroups,
    availableLocations,
    isSubmitting,
    showSuccess,
    submitError,
    updateField,
    updateLocations,
    handleSubmit,
    setShowSuccess,
  };
}
