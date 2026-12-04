const configuredApiBaseUrl = typeof import.meta.env.VITE_API_BASE_URL === 'string'
  ? import.meta.env.VITE_API_BASE_URL.trim()
  : '';
const API_BASE_URL = configuredApiBaseUrl || '';
const SESSION_STORAGE_KEY = 'stc-auth-session';

function readStoredSession(storageKey) {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = window.localStorage.getItem(storageKey);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    window.localStorage.removeItem(storageKey);
    return null;
  }
}

function writeStoredSession(storageKey, session) {
  if (typeof window === 'undefined') {
    return;
  }

  if (!session) {
    window.localStorage.removeItem(storageKey);
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(session));
}

async function parseResponse(response) {
  if (!response.ok) {
    let message = 'Gagal terhubung ke backend';

    try {
      const error = await response.json();
      message = error.message || message;
    } catch {
      message = response.statusText || message;
    }

    throw new Error(message);
  }

  return response.json();
}

function isTokenExpiringSoon(expiresAt) {
  if (!expiresAt) {
    return false;
  }

  return Date.parse(expiresAt) <= Date.now() + 60 * 1000;
}

function createSseParser(onEvent) {
  let buffer = '';

  return (chunk) => {
    buffer += chunk;
    const frames = buffer.split('\n\n');
    buffer = frames.pop() || '';

    frames.forEach((frame) => {
      const lines = frame.split('\n');
      let eventName = 'message';
      const dataLines = [];

      lines.forEach((line) => {
        if (!line || line.startsWith(':')) {
          return;
        }

        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
          return;
        }

        if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trim());
        }
      });

      if (dataLines.length > 0) {
        onEvent(eventName, dataLines.join('\n'));
      }
    });
  };
}

export function createApiClient(
  baseUrl = API_BASE_URL,
  options = {},
) {
  const {
    credentials = null,
    persistSession = true,
    storageKey = SESSION_STORAGE_KEY,
  } = options;

  let session = persistSession ? readStoredSession(storageKey) : null;

  function storeSession(payload) {
    session = {
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      tokenType: payload.tokenType,
      expiresIn: payload.expiresIn,
      accessTokenExpiresAt: payload.accessTokenExpiresAt,
      refreshTokenExpiresAt: payload.refreshTokenExpiresAt,
      user: payload.user,
    };
    if (persistSession) {
      writeStoredSession(storageKey, session);
    }
    return session;
  }

  function updateSessionUser(nextUser) {
    if (!session) {
      return null;
    }

    session = {
      ...session,
      user: {
        ...session.user,
        ...nextUser,
      },
    };

    if (persistSession) {
      writeStoredSession(storageKey, session);
    }

    return session.user;
  }

  function clearSession() {
    session = null;
    if (persistSession) {
      writeStoredSession(storageKey, null);
    }
  }

  async function login(inputCredentials = credentials) {
    if (!inputCredentials?.username || !inputCredentials?.password) {
      throw new Error('Username dan password wajib diisi');
    }

    const response = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(inputCredentials),
    });

    const payload = await parseResponse(response);
    return storeSession(payload);
  }

  async function refresh() {
    if (!session?.refreshToken) {
      clearSession();
      throw new Error('Sesi login telah berakhir');
    }

    const response = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });

    const payload = await parseResponse(response);
    return storeSession(payload);
  }

  async function ensureValidAccessToken() {
    if (!session?.accessToken) {
      if (!credentials) {
        throw new Error('Silakan login terlebih dahulu');
      }

      await login(credentials);
      return;
    }

    if (isTokenExpiringSoon(session.accessTokenExpiresAt)) {
      try {
        await refresh();
      } catch (error) {
        clearSession();
        throw error;
      }
    }
  }

  async function request(path, options = {}, retry = true) {
    await ensureValidAccessToken();

    const response = await fetch(`${baseUrl}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.accessToken}`,
        ...(options.headers || {}),
      },
      ...options,
    });

    if (response.status === 401 && retry) {
      try {
        await refresh();
        return request(path, options, false);
      } catch (error) {
        clearSession();

        if (!credentials) {
          throw error;
        }

        await login(credentials);
        return request(path, options, false);
      }
    }

    return parseResponse(response);
  }

  return {
    login,
    async logout() {
      if (session?.refreshToken) {
        try {
          await fetch(`${baseUrl}/auth/logout`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refreshToken: session.refreshToken }),
          });
        } catch {
        }
      }

      clearSession();
    },
    getSession() {
      return session;
    },
    refresh,
    changePassword(payload) {
      return request('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    async updateOwnProfile(payload) {
      const user = await request('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      updateSessionUser(user);
      return user;
    },
    fetchDashboard() {
      return request('/api/dashboard');
    },
    fetchPatientLiveFeed(patientId, params = {}) {
      const query = new URLSearchParams();

      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          query.set(key, String(value));
        }
      });

      const suffix = query.size > 0 ? `?${query.toString()}` : '';
      return request(`/api/patients/${patientId}/live-feed${suffix}`);
    },
    async streamPatientLiveFeed(patientId, params = {}, handlers = {}) {
      const { signal, onMessage, onError } = handlers;
      const query = new URLSearchParams();

      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          query.set(key, String(value));
        }
      });

      const suffix = query.size > 0 ? `?${query.toString()}` : '';

      const openStream = async (retry = true) => {
        await ensureValidAccessToken();

        const response = await fetch(`${baseUrl}/api/patients/${patientId}/live-stream${suffix}`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
            Accept: 'text/event-stream',
          },
          signal,
        });

        if (response.status === 401 && retry) {
          await refresh();
          return openStream(false);
        }

        if (!response.ok || !response.body) {
          throw new Error(`Gagal membuka live stream pasien (${response.status})`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        const parseChunk = createSseParser((eventName, rawPayload) => {
          if (!onMessage) {
            return;
          }

          try {
            onMessage({ event: eventName, data: JSON.parse(rawPayload) });
          } catch (error) {
            onError?.(error);
          }
        });

        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            break;
          }

          parseChunk(decoder.decode(value, { stream: true }));
        }
      };

      try {
        await openStream(true);
      } catch (error) {
        if (!signal?.aborted) {
          onError?.(error);
        }
      }
    },
    async streamWorkflowLiveFeed(params = {}, handlers = {}) {
      const { signal, onMessage, onError } = handlers;
      const query = new URLSearchParams();

      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          query.set(key, String(value));
        }
      });

      const suffix = query.size > 0 ? `?${query.toString()}` : '';

      const openStream = async (retry = true) => {
        await ensureValidAccessToken();

        const response = await fetch(`${baseUrl}/api/workflow/live-stream${suffix}`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
            Accept: 'text/event-stream',
          },
          signal,
        });

        if (response.status === 401 && retry) {
          await refresh();
          return openStream(false);
        }

        if (!response.ok || !response.body) {
          throw new Error(`Gagal membuka live stream workflow (${response.status})`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        const parseChunk = createSseParser((eventName, rawPayload) => {
          if (!onMessage) {
            return;
          }

          try {
            onMessage({ event: eventName, data: JSON.parse(rawPayload) });
          } catch (error) {
            onError?.(error);
          }
        });

        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            break;
          }

          parseChunk(decoder.decode(value, { stream: true }));
        }
      };

      try {
        await openStream(true);
      } catch (error) {
        if (!signal?.aborted) {
          onError?.(error);
        }
      }
    },
    createDischarge(payload) {
      return request('/api/patients/discharge', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    evaluatePatient(patientId, payload) {
      return request(`/api/patients/${patientId}/evaluate`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    addPatientTherapyChange(patientId, payload) {
      return request(`/api/patients/${patientId}/therapy-changes`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    updatePatientMedicationCatalogEntry(patientId, medicationId, payload) {
      return request(`/api/patients/${patientId}/medications/${medicationId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    stopPatientMedicationCatalogEntry(patientId, medicationId, payload) {
      return request(`/api/patients/${patientId}/medications/${medicationId}/stop`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    reactivatePatientMedicationCatalogEntry(patientId, medicationId) {
      return request(`/api/patients/${patientId}/medications/${medicationId}/reactivate`, {
        method: 'PATCH',
        body: JSON.stringify({}),
      });
    },
    requestExpeditedControl(patientId, payload) {
      return request(`/api/patients/${patientId}/expedited-control`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    respondExpeditedControl(patientId, payload) {
      return request(`/api/patients/${patientId}/expedited-control`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    updatePatientWorkflowStatus(patientId, payload) {
      return request(`/api/patients/${patientId}/workflow-status`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    updatePatientKaderAssignment(patientId, payload) {
      return request(`/api/patients/${patientId}/kader-assignment`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    updatePatientKaderVisitStatus(patientId, payload) {
      return request(`/api/patients/${patientId}/kader-visit-status`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    updatePatientMedicationTracker(patientId, payload) {
      return request(`/api/patients/${patientId}/medication-tracker`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    updatePatientSelfCheckDraft(patientId, payload) {
      return request(`/api/patients/${patientId}/self-check-draft`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    markPatientBackendAlertsRead(patientId, payload) {
      return request(`/api/patients/${patientId}/backend-alerts/read`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    markWorkflowNotificationsRead(payload) {
      return request('/api/workflow/notifications/read', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    updateSyncLogStatus(logId, payload) {
      return request(`/api/sync-logs/${logId}/status`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    resolveAlert(alertId, resolutionNote) {
      return request(`/api/alerts/${alertId}/resolve`, {
        method: 'PATCH',
        body: JSON.stringify({ resolutionNote }),
      });
    },
    fetchUsers(params = {}) {
      const query = new URLSearchParams();

      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          query.set(key, String(value));
        }
      });

      const suffix = query.size > 0 ? `?${query.toString()}` : '';
      return request(`/api/users${suffix}`);
    },
    fetchAuditLogs(params = {}) {
      const query = new URLSearchParams();

      if (typeof params === 'number') {
        query.set('limit', String(params));
      } else {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== '') {
            query.set(key, String(value));
          }
        });
      }

      const suffix = query.size > 0 ? `?${query.toString()}` : '';
      return request(`/api/audit-logs${suffix}`);
    },
    createUser(payload) {
      return request('/api/users', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    importUsers(payload) {
      return request('/api/users/import', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    updateUser(userId, payload) {
      return request(`/api/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    deleteUser(userId) {
      return request(`/api/users/${userId}`, {
        method: 'DELETE',
      });
    },
  };
}

const defaultClient = createApiClient();

export function login(credentials) {
  return defaultClient.login(credentials);
}

export function logout() {
  return defaultClient.logout();
}

export function getSession() {
  return defaultClient.getSession();
}

export function refreshSession() {
  return defaultClient.refresh();
}

export function changePassword(payload) {
  return defaultClient.changePassword(payload);
}

export function updateOwnProfile(payload) {
  return defaultClient.updateOwnProfile(payload);
}

export function fetchDashboard() {
  return defaultClient.fetchDashboard();
}

export function fetchPatientLiveFeed(patientId, params) {
  return defaultClient.fetchPatientLiveFeed(patientId, params);
}

export function streamPatientLiveFeed(patientId, params, handlers) {
  return defaultClient.streamPatientLiveFeed(patientId, params, handlers);
}

export function streamWorkflowLiveFeed(params, handlers) {
  return defaultClient.streamWorkflowLiveFeed(params, handlers);
}

export function createDischarge(payload) {
  return defaultClient.createDischarge(payload);
}

export function evaluatePatient(patientId, payload) {
  return defaultClient.evaluatePatient(patientId, payload);
}

export function addPatientTherapyChange(patientId, payload) {
  return defaultClient.addPatientTherapyChange(patientId, payload);
}

export function updatePatientMedicationCatalogEntry(patientId, medicationId, payload) {
  return defaultClient.updatePatientMedicationCatalogEntry(patientId, medicationId, payload);
}

export function stopPatientMedicationCatalogEntry(patientId, medicationId, payload) {
  return defaultClient.stopPatientMedicationCatalogEntry(patientId, medicationId, payload);
}

export function reactivatePatientMedicationCatalogEntry(patientId, medicationId) {
  return defaultClient.reactivatePatientMedicationCatalogEntry(patientId, medicationId);
}

export function requestExpeditedControl(patientId, payload) {
  return defaultClient.requestExpeditedControl(patientId, payload);
}

export function respondExpeditedControl(patientId, payload) {
  return defaultClient.respondExpeditedControl(patientId, payload);
}

export function updatePatientWorkflowStatus(patientId, payload) {
  return defaultClient.updatePatientWorkflowStatus(patientId, payload);
}

export function updatePatientKaderAssignment(patientId, payload) {
  return defaultClient.updatePatientKaderAssignment(patientId, payload);
}

export function updatePatientKaderVisitStatus(patientId, payload) {
  return defaultClient.updatePatientKaderVisitStatus(patientId, payload);
}

export function updatePatientMedicationTracker(patientId, payload) {
  return defaultClient.updatePatientMedicationTracker(patientId, payload);
}

export function updatePatientSelfCheckDraft(patientId, payload) {
  return defaultClient.updatePatientSelfCheckDraft(patientId, payload);
}

export function markPatientBackendAlertsRead(patientId, payload) {
  return defaultClient.markPatientBackendAlertsRead(patientId, payload);
}

export function markWorkflowNotificationsRead(payload) {
  return defaultClient.markWorkflowNotificationsRead(payload);
}

export function updateSyncLogStatus(logId, payload) {
  return defaultClient.updateSyncLogStatus(logId, payload);
}

export function resolveAlert(alertId, resolutionNote) {
  return defaultClient.resolveAlert(alertId, resolutionNote);
}

export function fetchUsers(params = {}) {
  return defaultClient.fetchUsers(params);
}

export function fetchAuditLogs(params) {
  return defaultClient.fetchAuditLogs(params);
}

export function createUser(payload) {
  return defaultClient.createUser(payload);
}

export function importUsers(payload) {
  return defaultClient.importUsers(payload);
}

export function updateUser(userId, payload) {
  return defaultClient.updateUser(userId, payload);
}

export function deleteUser(userId) {
  return defaultClient.deleteUser(userId);
}