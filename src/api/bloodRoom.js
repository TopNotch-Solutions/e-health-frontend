import { apiRequest } from './client';

const BASE = '/api/v1/blood-room';

export function getBloodRoomTestCatalog() {
  return apiRequest(`${BASE}/tests`);
}

export function getBloodRoomQueue() {
  return apiRequest(`${BASE}/queue`);
}

export function getBloodRoomOrder(id) {
  return apiRequest(`${BASE}/orders/${id}`);
}

export function getBloodRoomOrdersByVisit(visitId) {
  return apiRequest(`${BASE}/visit/${visitId}`);
}

export function startBloodRoomOrder(id) {
  return apiRequest(`${BASE}/orders/${id}/start`, { method: 'POST' });
}

export function collectBloodRoomSample(id) {
  return apiRequest(`${BASE}/orders/${id}/collect`, { method: 'POST' });
}

export function rejectBloodRoomSample(id, reason) {
  return apiRequest(`${BASE}/orders/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export function scanBloodRoomBarcode(id, barcode) {
  return apiRequest(`${BASE}/orders/${id}/scan`, {
    method: 'POST',
    body: JSON.stringify({ barcode }),
  });
}

export function publishBloodRoomResults(id, body) {
  return apiRequest(`${BASE}/orders/${id}/results`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function getBloodRoomRetention() {
  return apiRequest(`${BASE}/retention`);
}

export function disposeBloodRoomSample(id, barcode, notes) {
  return apiRequest(`${BASE}/samples/${id}/dispose`, {
    method: 'POST',
    body: JSON.stringify({ barcode, notes }),
  });
}
