/**
 * src/services/exportRegistrations/exportRegistrationService.js
 * Real API service for Export Registrations (IEC / LUT / REX / AD Code).
 */

import { axiosInstance } from '../../axiosConfig/axiosInstance';
import { EXPORT_REGISTRATION_ENDPOINTS } from './exportRegistrationEndpoints';
import { normalizeApiError } from '../../utils/apiError';

export async function listExportRegistrations() {
  try {
    const response = await axiosInstance.get(EXPORT_REGISTRATION_ENDPOINTS.LIST);
    return Array.isArray(response.data) ? response.data : [];
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function getExportRegistrationById(id) {
  try {
    const response = await axiosInstance.get(EXPORT_REGISTRATION_ENDPOINTS.BY_ID(id));
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function createExportRegistration(payload) {
  try {
    const response = await axiosInstance.post(EXPORT_REGISTRATION_ENDPOINTS.LIST, payload);
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function updateExportRegistration(id, payload) {
  try {
    const response = await axiosInstance.put(EXPORT_REGISTRATION_ENDPOINTS.BY_ID(id), payload);
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function updateExportRegistrationStatus(id, isActive) {
  try {
    const response = await axiosInstance.patch(EXPORT_REGISTRATION_ENDPOINTS.STATUS(id), {
      isActive: Boolean(isActive),
    });
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function deleteExportRegistration(id) {
  try {
    await axiosInstance.delete(EXPORT_REGISTRATION_ENDPOINTS.BY_ID(id));
    return true;
  } catch (err) {
    throw normalizeApiError(err);
  }
}
