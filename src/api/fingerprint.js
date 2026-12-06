import { getApiBase } from './apiBase';
import { getAccessToken } from './authSession';

export const FINGERPRINT_AGENT_URL = (
  process.env.REACT_APP_FINGERPRINT_AGENT_URL || 'http://127.0.0.1:17341'
).replace(/\/$/, '');

const AGENT_TIMEOUT_MS = 70000;

async function readJson(res) {
  return res.json().catch(() => ({}));
}

async function fetchWithTimeout(url, options = {}, timeoutMs = AGENT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function getFingerprintAgentStatus() {
  const res = await fetchWithTimeout(`${FINGERPRINT_AGENT_URL}/status`, { method: 'GET' }, 2500);
  const json = await readJson(res);
  if (!res.ok || json.success === false) {
    throw new Error(json.message || 'Fingerprint agent is not ready');
  }
  return json.data || json;
}

export async function captureFingerprint({ mode = 'capture', mockKey } = {}) {
  const path = mode === 'enroll' ? '/enroll' : '/capture';
  const res = await fetchWithTimeout(`${FINGERPRINT_AGENT_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mockKey ? { mock_key: mockKey } : {}),
  });
  const json = await readJson(res);
  if (!res.ok || json.success === false || !json.data?.template) {
    throw new Error(json.message || 'Fingerprint capture failed');
  }
  return json.data;
}

export async function fetchFingerprintCandidates() {
  const res = await fetch(`${getApiBase()}/api/v1/auth/login/fingerprint/candidates`);
  const json = await readJson(res);
  if (!res.ok || json.success === false) {
    throw new Error(json.message || 'Could not load fingerprint candidates');
  }
  return json.data?.candidates || [];
}

export async function matchFingerprintOnAgent({ probe, candidates }) {
  const res = await fetchWithTimeout(`${FINGERPRINT_AGENT_URL}/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ probe, candidates }),
  });
  const json = await readJson(res);
  if (!res.ok || json.success === false || !json.data?.match_token) {
    throw new Error(json.message || 'Fingerprint was not recognised');
  }
  return json.data;
}

/**
 * Capture-time login: match on the local Windows agent (Hikvision SDK), then
 * prove that match to the API. Required when the API runs on Linux without the DLL.
 */
export async function loginWithFingerprint(template) {
  const candidates = await fetchFingerprintCandidates();
  if (!candidates.length) {
    throw new Error('No enrolled fingerprints are available to match');
  }

  const match = await matchFingerprintOnAgent({ probe: template, candidates });

  const res = await fetch(`${getApiBase()}/api/v1/auth/login/fingerprint`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // Prefer canonical template returned with the proof (same bytes the agent signed).
      template: match.template || template,
      user_id: String(match.user_id),
      match_token: match.match_token,
      timestamp: match.timestamp,
    }),
  });
  const json = await readJson(res);
  if (!res.ok || json.success === false) {
    throw new Error(json.message || 'Fingerprint was not recognised');
  }
  return json;
}

export async function enrollStaffFingerprint(userId, { template, quality }) {
  const token = getAccessToken();
  const res = await fetch(`${getApiBase()}/api/v1/admin/users/${userId}/fingerprint`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      fingerprint_template: template,
      fingerprint_quality: quality,
    }),
  });
  const json = await readJson(res);
  if (!res.ok || json.success === false) {
    throw new Error(json.message || 'Could not save fingerprint');
  }
  return json.data;
}
