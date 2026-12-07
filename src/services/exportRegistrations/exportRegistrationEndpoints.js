/**
 * src/services/exportRegistrations/exportRegistrationEndpoints.js
 * Centralized API endpoint constants for Export Registrations (Admin settings).
 */

export const EXPORT_REGISTRATION_ENDPOINTS = {
  LIST: '/api/export-registrations',
  BY_ID: (id) => `/api/export-registrations/${id}`,
  STATUS: (id) => `/api/export-registrations/${id}/status`,
};
