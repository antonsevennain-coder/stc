import React, { Suspense, lazy, useState, useEffect, useCallback, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  Activity, AlertTriangle, ArrowRight, ArrowRightLeft, BarChart3,
  ClipboardList, FileText, PhoneOutgoing, Printer, User,
  Stethoscope, Home, Smartphone,
  RefreshCw, LogOut, Users, Layers,
} from 'lucide-react';
import {
  changePassword as changePasswordRequest,
  createDischarge,
  createUser as createUserRequest,
  deleteUser as deleteUserRequest,
  evaluatePatient,
  fetchAuditLogs as fetchAuditLogsRequest,
  fetchDashboard,
  fetchUsers as fetchUsersRequest,
  getSession,
  importUsers as importUsersRequest,
  login as loginRequest,
  logout as logoutRequest,
  resolveAlert as resolveAlertRequest,
  markPatientBackendAlertsRead as markPatientBackendAlertsReadRequest,
  markWorkflowNotificationsRead as markWorkflowNotificationsReadRequest,
  streamWorkflowLiveFeed,
  streamPatientLiveFeed,
  updateSyncLogStatus as updateSyncLogStatusRequest,
  updateOwnProfile as updateOwnProfileRequest,
  updatePatientKaderAssignment as updatePatientKaderAssignmentRequest,
  updatePatientKaderVisitStatus as updatePatientKaderVisitStatusRequest,
  addPatientTherapyChange as addPatientTherapyChangeRequest,
  reactivatePatientMedicationCatalogEntry as reactivatePatientMedicationCatalogEntryRequest,
  requestExpeditedControl as requestExpeditedControlRequest,
  respondExpeditedControl as respondExpeditedControlRequest,
  stopPatientMedicationCatalogEntry as stopPatientMedicationCatalogEntryRequest,
  updatePatientMedicationTracker as updatePatientMedicationTrackerRequest,
  updatePatientMedicationCatalogEntry as updatePatientMedicationCatalogEntryRequest,
  updatePatientSelfCheckDraft as updatePatientSelfCheckDraftRequest,
  updatePatientWorkflowStatus as updatePatientWorkflowStatusRequest,
  updateUser as updateUserRequest,
} from './api';
import { ForcePasswordChangeScreen, LoginScreen } from './app/authScreens';
import { roleTabAccess } from './app/constants';
import { hydrateWorkflowSteps, normalizeSyncLog } from './app/helpers';

const loadModulRS = () => import('./app/modules/ModulRS');
const loadModulPuskesmas = () => import('./app/modules/ModulPuskesmas');
const loadModulKader = () => import('./app/modules/ModulKader');
const loadModulPasien = () => import('./app/modules/ModulPasien');
const loadModulWorkflow = () => import('./app/modules/ModulWorkflow');
const loadModulAdminUser = () => import('./app/modules/ModulAdminUser');

const ModulRS = lazy(loadModulRS);
const ModulPuskesmas = lazy(loadModulPuskesmas);
const ModulKader = lazy(loadModulKader);
const ModulPasien = lazy(loadModulPasien);
const ModulWorkflow = lazy(loadModulWorkflow);
const ModulAdminUser = lazy(loadModulAdminUser);

const modulePreloaders = {
  RS: loadModulRS,
  PUSKESMAS: loadModulPuskesmas,
  KADER: loadModulKader,
  PASIEN: loadModulPasien,
  WORKFLOW: loadModulWorkflow,
  ADMIN: loadModulAdminUser,
};

const defaultUserListMeta = {
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 1,
  hasPreviousPage: false,
  hasNextPage: false,
};

const defaultAuditLogMeta = {
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 1,
  hasPreviousPage: false,
  hasNextPage: false,
};

const defaultAppBranding = {
  audienceLabel: 'pengguna',
  appTitle: 'Subang Transisi Care',
};

function getRestrictedRoleFromBranding(appBranding) {
  const audienceLabel = String(appBranding?.audienceLabel || '').toLowerCase();

  if (audienceLabel === 'pasien' || audienceLabel === 'kader') {
    return audienceLabel;
  }

  return '';
}

function getRoleRestrictionMessage(expectedRole) {
  if (expectedRole === 'pasien') {
    return 'APK MySTC hanya dapat digunakan dengan akun pasien.';
  }

  if (expectedRole === 'kader') {
    return 'APK STC Kader hanya dapat digunakan dengan akun kader.';
  }

  return 'Akun ini tidak dapat digunakan di aplikasi ini.';
}

export default function App() {
  const [session, setSession] = useState(() => getSession());
  const [activeTab, setActiveTab] = useState('RS');
  const [rsSubmenu, setRsSubmenu] = useState('dashboard');
  const [puskesmasSubmenu, setPuskesmasSubmenu] = useState('dashboard');
  const [appBranding, setAppBranding] = useState(defaultAppBranding);
  const [viewportWidth, setViewportWidth] = useState(() => (
    typeof window === 'undefined' ? 1280 : window.innerWidth
  ));
  const [patients, setPatients] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [syncLog, setSyncLog] = useState([]);
  const [workflowSteps, setWorkflowSteps] = useState([]);
  const [selfCheckEntries, setSelfCheckEntries] = useState([]);
  const [assignableKaders, setAssignableKaders] = useState([]);
  const [patientNotificationState, setPatientNotificationState] = useState(null);
  const [workflowNotifications, setWorkflowNotifications] = useState([]);
  const [workflowNotificationState, setWorkflowNotificationState] = useState(null);
  const [users, setUsers] = useState([]);
  const [userListMeta, setUserListMeta] = useState(defaultUserListMeta);
  const [adminUserFilters, setAdminUserFilters] = useState({ search: '', role: '', page: 1, pageSize: 10 });
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLogMeta, setAuditLogMeta] = useState(defaultAuditLogMeta);
  const [auditLogFilters, setAuditLogFilters] = useState({ search: '', status: '', actionPrefix: '', dateFrom: '', dateTo: '', page: 1, pageSize: 10 });
  const [isLoading, setIsLoading] = useState(true);
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [isAuditLogsLoading, setIsAuditLogsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [authError, setAuthError] = useState('');
  const [userError, setUserError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [patientUnreadBackendAlertCount, setPatientUnreadBackendAlertCount] = useState(0);
  const [patientLiveConnectionStatus, setPatientLiveConnectionStatus] = useState('idle');
  const [patientLiveLastEventAtLabel, setPatientLiveLastEventAtLabel] = useState('');
  const [workflowLiveConnectionStatus, setWorkflowLiveConnectionStatus] = useState('idle');
  const [workflowLiveLastEventAtLabel, setWorkflowLiveLastEventAtLabel] = useState('');
  const [isWorkflowPanelInViewport, setIsWorkflowPanelInViewport] = useState(false);
  const [isDocumentVisible, setIsDocumentVisible] = useState(
    typeof document === 'undefined' ? true : document.visibilityState === 'visible',
  );
  const patientFeedCursorRef = useRef({ alertId: 0, syncLogId: 0, selfCheckEntryId: 0 });
  const workflowFeedCursorRef = useRef({ alertId: 0, syncLogId: 0 });
  const workflowStreamHealthRef = useRef({
    reconnectStreak: 0,
    stableCycles: 0,
    lastDisconnectAt: 0,
    lastConnectStartedAt: 0,
    lastMessageAt: 0,
  });

  const clearAuthenticatedState = useCallback(() => {
    setSession(null);
    setPatients([]);
    setAlerts([]);
    setSyncLog([]);
    setSelfCheckEntries([]);
    setAssignableKaders([]);
    setPatientNotificationState(null);
    setWorkflowNotifications([]);
    setWorkflowNotificationState(null);
    setWorkflowSteps([]);
    setWorkflowLiveConnectionStatus('offline');
    setWorkflowLiveLastEventAtLabel('');
    setUsers([]);
    setUserListMeta(defaultUserListMeta);
    setAdminUserFilters({ search: '', role: '', page: 1, pageSize: 10 });
    setAuditLogs([]);
    setAuditLogMeta(defaultAuditLogMeta);
    setAuditLogFilters({ search: '', status: '', actionPrefix: '', dateFrom: '', dateTo: '', page: 1, pageSize: 10 });
    setPatientUnreadBackendAlertCount(0);
    setPatientLiveConnectionStatus('offline');
    setPatientLiveLastEventAtLabel('');
    setErrorMessage('');
    setUserError('');
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const handleResize = () => {
      setViewportWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const resolveBranding = async () => {
      try {
        const appInfo = await CapacitorApp.getInfo();
        const appId = String(appInfo.id || '').toLowerCase();

        if (!isMounted) {
          return;
        }

        if (appId.includes('mystc')) {
          setAppBranding({
            audienceLabel: 'pasien',
            appTitle: 'Subang Transisi Care',
          });
          return;
        }

        if (appId.includes('stckader')) {
          setAppBranding({
            audienceLabel: 'kader',
            appTitle: 'Subang Transisi Care',
          });
        }
      } catch {
        if (isMounted) {
          setAppBranding(defaultAppBranding);
        }
      }
    };

    void resolveBranding();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') {
      return undefined;
    }

    let backButtonListener;

    const registerBackButtonHandler = async () => {
      backButtonListener = await CapacitorApp.addListener('backButton', async ({ canGoBack }) => {
        if (typeof window !== 'undefined') {
          const appBackEvent = new CustomEvent('stc:android-back-button', {
            cancelable: true,
            detail: {
              hasSession: Boolean(session?.accessToken),
              activeTab,
              role: session?.user?.role || '',
            },
          });

          const wasHandledByModule = !window.dispatchEvent(appBackEvent);
          if (wasHandledByModule) {
            return;
          }
        }

        if (canGoBack && typeof window !== 'undefined' && window.history.length > 1) {
          window.history.back();
          return;
        }

        try {
          await CapacitorApp.minimizeApp();
        } catch {
          await CapacitorApp.exitApp();
        }
      });
    };

    void registerBackButtonHandler();

    return () => {
      backButtonListener?.remove();
    };
  }, [activeTab, session?.accessToken, session?.user?.role]);

  useEffect(() => {
    const expectedRole = getRestrictedRoleFromBranding(appBranding);
    const actualRole = String(session?.user?.role || '').toLowerCase();

    if (!expectedRole || !session?.accessToken || !actualRole || actualRole === expectedRole) {
      return undefined;
    }

    let isDisposed = false;

    void logoutRequest().finally(() => {
      if (isDisposed) {
        return;
      }

      clearAuthenticatedState();
      setAuthError(getRoleRestrictionMessage(expectedRole));
    });

    return () => {
      isDisposed = true;
    };
  }, [appBranding, clearAuthenticatedState, session?.accessToken, session?.user?.role]);

  const getWorkflowActivationDelay = useCallback(() => {
    const { reconnectStreak, stableCycles, lastDisconnectAt } = workflowStreamHealthRef.current;

    if (reconnectStreak >= 4) {
      return 1600;
    }

    if (reconnectStreak >= 2) {
      return 1100;
    }

    if (stableCycles >= 3) {
      return 220;
    }

    if (stableCycles >= 1) {
      return 320;
    }

    if (reconnectStreak > 0 && Date.now() - lastDisconnectAt < 12000) {
      return 760;
    }

    return 420;
  }, []);

  const getWorkflowReconnectDelay = useCallback(() => {
    const { reconnectStreak, stableCycles } = workflowStreamHealthRef.current;

    if (reconnectStreak >= 4) {
      return 6200;
    }

    if (reconnectStreak >= 2) {
      return 4200;
    }

    if (stableCycles >= 2) {
      return 1800;
    }

    return 2800;
  }, []);

  const applyDashboardData = useCallback((data) => {
    setPatients(data.patients || []);
    setAlerts(data.alerts || []);
    setSyncLog((data.syncLogs || []).map(normalizeSyncLog));
    setSelfCheckEntries(data.selfCheckEntries || []);
    setAssignableKaders(data.assignableKaders || []);
    setPatientNotificationState(data.patientNotificationState || null);
    setWorkflowNotifications(data.workflowNotifications || []);
    setWorkflowNotificationState(data.workflowNotificationState || null);
    setWorkflowSteps(hydrateWorkflowSteps(data.workflowSteps || []));
    workflowFeedCursorRef.current = {
      alertId: Math.max(0, ...(data.alerts || []).map((item) => Number(item.id) || 0)),
      syncLogId: Math.max(0, ...(data.syncLogs || []).map((item) => Number(item.id) || 0)),
    };
    patientFeedCursorRef.current = {
      alertId: Math.max(0, ...(data.alerts || []).map((item) => Number(item.id) || 0)),
      syncLogId: Math.max(0, ...(data.syncLogs || []).map((item) => Number(item.id) || 0)),
      selfCheckEntryId: Math.max(0, ...(data.selfCheckEntries || []).map((item) => Number(item.id) || 0)),
    };
  }, []);

  const mergePatientIntoState = useCallback((nextPatient) => {
    if (!nextPatient?.id) {
      return;
    }

    setPatients((current) => current.map((patient) => (
      Number(patient.id) === Number(nextPatient.id) ? nextPatient : patient
    )));
  }, []);

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (!session?.accessToken) {
      if (!silent) {
        setIsLoading(false);
      }
      return;
    }

    if (session?.user?.mustChangePassword) {
      if (!silent) {
        setIsLoading(false);
      }
      return;
    }

    if (!silent) {
      setIsLoading(true);
    }

    try {
      const data = await fetchDashboard();
      applyDashboardData(data);
      setErrorMessage('');
    } catch (error) {
      if ((error.message || '').toLowerCase().includes('login') || (error.message || '').toLowerCase().includes('sesi')) {
        logoutRequest();
        setSession(null);
        setPatients([]);
        setAlerts([]);
        setSyncLog([]);
        setSelfCheckEntries([]);
        setAssignableKaders([]);
        setPatientNotificationState(null);
        setWorkflowNotifications([]);
        setWorkflowNotificationState(null);
        setWorkflowSteps([]);
        setWorkflowLiveConnectionStatus('offline');
        setWorkflowLiveLastEventAtLabel('');
        setPatientUnreadBackendAlertCount(0);
        setPatientLiveConnectionStatus('offline');
        setPatientLiveLastEventAtLabel('');
      }
      setErrorMessage(error.message || 'Backend tidak dapat diakses');
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, [applyDashboardData, session]);

  const mergePatientLiveFeed = useCallback((feed) => {
    if (feed?.patient) {
      mergePatientIntoState(feed.patient);
    }

    if (Array.isArray(feed?.alerts) && feed.alerts.length > 0) {
      setAlerts((current) => {
        const nextById = new Map(current.map((item) => [Number(item.id), item]));
        feed.alerts.forEach((item) => {
          nextById.set(Number(item.id), item);
        });
        return Array.from(nextById.values()).sort((left, right) => Number(right.id) - Number(left.id));
      });
    }

    if (Array.isArray(feed?.syncLogs) && feed.syncLogs.length > 0) {
      setSyncLog((current) => {
        const nextById = new Map(current.map((item) => [Number(item.id), item]));
        feed.syncLogs.map(normalizeSyncLog).forEach((item) => {
          nextById.set(Number(item.id), item);
        });
        return Array.from(nextById.values()).sort((left, right) => Number(right.id) - Number(left.id));
      });
    }

    if (Array.isArray(feed?.selfCheckEntries) && feed.selfCheckEntries.length > 0) {
      setSelfCheckEntries((current) => {
        const nextById = new Map(current.map((item) => [Number(item.id), item]));
        feed.selfCheckEntries.forEach((item) => {
          nextById.set(Number(item.id), item);
        });
        return Array.from(nextById.values()).sort((left, right) => Number(right.id) - Number(left.id));
      });
    }

    if (feed?.notificationState) {
      setPatientNotificationState(feed.notificationState);
    }

    if (feed?.latestCursor) {
      patientFeedCursorRef.current = {
        alertId: Math.max(patientFeedCursorRef.current.alertId, Number(feed.latestCursor.alertId) || 0),
        syncLogId: Math.max(patientFeedCursorRef.current.syncLogId, Number(feed.latestCursor.syncLogId) || 0),
        selfCheckEntryId: Math.max(patientFeedCursorRef.current.selfCheckEntryId, Number(feed.latestCursor.selfCheckEntryId) || 0),
      };
    }
  }, [mergePatientIntoState]);

  const mergeWorkflowLiveFeed = useCallback((feed) => {
    if (Array.isArray(feed?.patients) && feed.patients.length > 0) {
      setPatients(feed.patients);
    }

    if (Array.isArray(feed?.alerts) && feed.alerts.length > 0) {
      setAlerts((current) => {
        const nextById = new Map(current.map((item) => [Number(item.id), item]));
        feed.alerts.forEach((item) => {
          nextById.set(Number(item.id), item);
        });
        return Array.from(nextById.values()).sort((left, right) => Number(right.id) - Number(left.id));
      });
    }

    if (Array.isArray(feed?.syncLogs) && feed.syncLogs.length > 0) {
      setSyncLog((current) => {
        const nextById = new Map(current.map((item) => [Number(item.id), item]));
        feed.syncLogs.map(normalizeSyncLog).forEach((item) => {
          nextById.set(Number(item.id), item);
        });
        return Array.from(nextById.values()).sort((left, right) => Number(right.id) - Number(left.id));
      });
    }

    if (Array.isArray(feed?.workflowNotifications)) {
      setWorkflowNotifications(feed.workflowNotifications);
    }

    if (feed?.workflowNotificationState) {
      setWorkflowNotificationState(feed.workflowNotificationState);
    }

    if (feed?.latestCursor) {
      workflowFeedCursorRef.current = {
        alertId: Math.max(workflowFeedCursorRef.current.alertId, Number(feed.latestCursor.alertId) || 0),
        syncLogId: Math.max(workflowFeedCursorRef.current.syncLogId, Number(feed.latestCursor.syncLogId) || 0),
      };
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!session?.accessToken || session?.user?.mustChangePassword) {
      return;
    }

    const allowedTabs = roleTabAccess[session.user.role] || [];
    allowedTabs.forEach((tabId) => {
      void modulePreloaders[tabId]?.();
    });
  }, [session]);

  useEffect(() => {
    if (!session?.accessToken || session?.user?.mustChangePassword || !isDocumentVisible) {
      return undefined;
    }

    const role = session?.user?.role;
    const workflowStreamActive = ['superadmin', 'admin'].includes(role)
      && activeTab === 'WORKFLOW'
      && isWorkflowPanelInViewport;

    if (role === 'pasien' || workflowStreamActive) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      void loadDashboard({ silent: true });
    }, 12000);

    return () => window.clearInterval(intervalId);
  }, [activeTab, isDocumentVisible, isWorkflowPanelInViewport, loadDashboard, session]);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }

    const handleVisibilityChange = () => {
      setIsDocumentVisible(document.visibilityState === 'visible');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (session?.user?.role !== 'pasien' || session?.user?.mustChangePassword) {
      setPatientLiveConnectionStatus('idle');
      setPatientLiveLastEventAtLabel('');
      return undefined;
    }

    const patientId = Number(patients[0]?.id || session?.user?.patientId || 0);

    if (!patientId) {
      return undefined;
    }

    let isDisposed = false;
    let reconnectTimerId = null;
    let streamAbortController = null;

    const startPatientStream = () => {
      if (isDisposed) {
        return;
      }

      setPatientLiveConnectionStatus((current) => (current === 'live' ? 'reconnecting' : 'connecting'));
      streamAbortController = new AbortController();

      void streamPatientLiveFeed(
        patientId,
        {
          afterAlertId: patientFeedCursorRef.current.alertId,
          afterSyncLogId: patientFeedCursorRef.current.syncLogId,
          afterCheckInEntryId: patientFeedCursorRef.current.selfCheckEntryId,
          limit: 12,
        },
        {
          signal: streamAbortController.signal,
          onMessage: ({ event, data }) => {
            if (!isDisposed && event === 'patient-live-feed') {
              setPatientLiveConnectionStatus('live');
              setPatientLiveLastEventAtLabel(new Date().toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
              }));
              mergePatientLiveFeed(data);
            }
          },
          onError: () => {
            if (!isDisposed) {
              setPatientLiveConnectionStatus('reconnecting');
            }
          },
        },
      ).finally(() => {
        if (isDisposed || streamAbortController?.signal.aborted) {
          return;
        }

        setPatientLiveConnectionStatus('reconnecting');
        reconnectTimerId = window.setTimeout(() => {
          startPatientStream();
        }, 3000);
      });
    };

    startPatientStream();

    return () => {
      isDisposed = true;
      if (reconnectTimerId) {
        window.clearTimeout(reconnectTimerId);
      }
      streamAbortController?.abort();
    };
  }, [mergePatientLiveFeed, patients, session]);

  useEffect(() => {
    if (!['superadmin', 'admin'].includes(session?.user?.role)
      || session?.user?.mustChangePassword
      || activeTab !== 'WORKFLOW'
      || !isDocumentVisible
      || !isWorkflowPanelInViewport) {
      setWorkflowLiveConnectionStatus('idle');
      setWorkflowLiveLastEventAtLabel('');
      return undefined;
    }

    let isDisposed = false;
    let activationTimerId = null;
    let reconnectTimerId = null;
    let streamAbortController = null;

    const startWorkflowStream = () => {
      if (isDisposed) {
        return;
      }

      workflowStreamHealthRef.current.lastConnectStartedAt = Date.now();
      workflowStreamHealthRef.current.lastMessageAt = 0;
      setWorkflowLiveConnectionStatus((current) => (current === 'live' ? 'reconnecting' : 'connecting'));
      streamAbortController = new AbortController();

      void streamWorkflowLiveFeed(
        {
          afterAlertId: workflowFeedCursorRef.current.alertId,
          afterSyncLogId: workflowFeedCursorRef.current.syncLogId,
        },
        {
          signal: streamAbortController.signal,
          onMessage: ({ event, data }) => {
            if (!isDisposed && event === 'workflow-live-feed') {
              workflowStreamHealthRef.current.lastMessageAt = Date.now();
              setWorkflowLiveConnectionStatus('live');
              setWorkflowLiveLastEventAtLabel(new Date().toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
              }));
              mergeWorkflowLiveFeed(data);
            }
          },
          onError: () => {
            if (!isDisposed) {
              setWorkflowLiveConnectionStatus('reconnecting');
            }
          },
        },
      ).finally(() => {
        if (isDisposed || streamAbortController?.signal.aborted) {
          return;
        }

        const now = Date.now();
        const { lastConnectStartedAt, lastMessageAt } = workflowStreamHealthRef.current;
        const sessionDuration = now - (lastConnectStartedAt || now);
        const hadLiveTraffic = Boolean(lastMessageAt && lastMessageAt >= lastConnectStartedAt);
        const wasStableSession = hadLiveTraffic || sessionDuration >= 25000;

        workflowStreamHealthRef.current.lastDisconnectAt = now;

        if (wasStableSession) {
          workflowStreamHealthRef.current.reconnectStreak = 0;
          workflowStreamHealthRef.current.stableCycles = Math.min(workflowStreamHealthRef.current.stableCycles + 1, 4);
        } else {
          workflowStreamHealthRef.current.reconnectStreak = Math.min(workflowStreamHealthRef.current.reconnectStreak + 1, 6);
          workflowStreamHealthRef.current.stableCycles = 0;
        }

        setWorkflowLiveConnectionStatus('reconnecting');
        reconnectTimerId = window.setTimeout(() => {
          startWorkflowStream();
        }, getWorkflowReconnectDelay());
      });
    };

    activationTimerId = window.setTimeout(() => {
      startWorkflowStream();
    }, getWorkflowActivationDelay());

    return () => {
      isDisposed = true;
      if (activationTimerId) {
        window.clearTimeout(activationTimerId);
      }
      if (reconnectTimerId) {
        window.clearTimeout(reconnectTimerId);
      }
      streamAbortController?.abort();
    };
  }, [activeTab, getWorkflowActivationDelay, getWorkflowReconnectDelay, isDocumentVisible, isWorkflowPanelInViewport, mergeWorkflowLiveFeed, session]);

  const reloadAfterMutation = async (action) => {
    const result = await action();
    const dashboard = await fetchDashboard();
    applyDashboardData(dashboard);
    setErrorMessage('');
    return result;
  };

  const handleDischarge = async (payload) => {
    try {
      return await reloadAfterMutation(() => createDischarge(payload));
    } catch (error) {
      setErrorMessage(error.message || 'Gagal menyimpan discharge planning');
      throw error;
    }
  };

  const handleEvaluatePatient = async (patientId, payload, source) => {
    try {
      return await reloadAfterMutation(() => evaluatePatient(patientId, { ...payload, source }));
    } catch (error) {
      setErrorMessage(error.message || 'Gagal mengevaluasi data pasien');
      throw error;
    }
  };

  const handleUpdateMedicationTracker = useCallback(async (patientId, payload) => {
    try {
      const response = await updatePatientMedicationTrackerRequest(patientId, payload);
      const { latestSyncLog, ...updatedPatient } = response;
      mergePatientIntoState(updatedPatient);
      if (latestSyncLog) {
        setSyncLog((current) => [normalizeSyncLog(latestSyncLog), ...current.filter((item) => item.id !== latestSyncLog.id)]);
      }
      setErrorMessage('');
      return updatedPatient;
    } catch (error) {
      setErrorMessage(error.message || 'Gagal menyimpan tracker minum obat');
      throw error;
    }
  }, [mergePatientIntoState]);

  const handleAddPatientTherapyChange = useCallback(async (patientId, payload) => {
    try {
      const response = await addPatientTherapyChangeRequest(patientId, payload);
      const { latestSyncLog, ...updatedPatient } = response;
      mergePatientIntoState(updatedPatient);
      if (latestSyncLog) {
        setSyncLog((current) => [normalizeSyncLog(latestSyncLog), ...current.filter((item) => item.id !== latestSyncLog.id)]);
      }
      setErrorMessage('');
      return updatedPatient;
    } catch (error) {
      setErrorMessage(error.message || 'Gagal menyimpan terapi tambahan Puskesmas');
      throw error;
    }
  }, [mergePatientIntoState]);

  const handleUpdatePatientMedicationCatalogEntry = useCallback(async (patientId, medicationId, payload) => {
    try {
      const response = await updatePatientMedicationCatalogEntryRequest(patientId, medicationId, payload);
      const { latestSyncLog, ...updatedPatient } = response;
      mergePatientIntoState(updatedPatient);
      if (latestSyncLog) {
        setSyncLog((current) => [normalizeSyncLog(latestSyncLog), ...current.filter((item) => item.id !== latestSyncLog.id)]);
      }
      setErrorMessage('');
      return updatedPatient;
    } catch (error) {
      setErrorMessage(error.message || 'Gagal memperbarui obat Puskesmas');
      throw error;
    }
  }, [mergePatientIntoState]);

  const handleStopPatientMedicationCatalogEntry = useCallback(async (patientId, medicationId, payload) => {
    try {
      const response = await stopPatientMedicationCatalogEntryRequest(patientId, medicationId, payload);
      const { latestSyncLog, ...updatedPatient } = response;
      mergePatientIntoState(updatedPatient);
      if (latestSyncLog) {
        setSyncLog((current) => [normalizeSyncLog(latestSyncLog), ...current.filter((item) => item.id !== latestSyncLog.id)]);
      }
      setErrorMessage('');
      return updatedPatient;
    } catch (error) {
      setErrorMessage(error.message || 'Gagal menghentikan obat Puskesmas');
      throw error;
    }
  }, [mergePatientIntoState]);

  const handleReactivatePatientMedicationCatalogEntry = useCallback(async (patientId, medicationId) => {
    try {
      const response = await reactivatePatientMedicationCatalogEntryRequest(patientId, medicationId);
      const { latestSyncLog, ...updatedPatient } = response;
      mergePatientIntoState(updatedPatient);
      if (latestSyncLog) {
        setSyncLog((current) => [normalizeSyncLog(latestSyncLog), ...current.filter((item) => item.id !== latestSyncLog.id)]);
      }
      setErrorMessage('');
      return updatedPatient;
    } catch (error) {
      setErrorMessage(error.message || 'Gagal mengaktifkan kembali obat Puskesmas');
      throw error;
    }
  }, [mergePatientIntoState]);

  const handleRequestExpeditedControl = useCallback(async (patientId, payload) => {
    try {
      const response = await requestExpeditedControlRequest(patientId, payload);
      const { latestSyncLog, ...updatedPatient } = response;
      mergePatientIntoState(updatedPatient);
      if (latestSyncLog) {
        setSyncLog((current) => [normalizeSyncLog(latestSyncLog), ...current.filter((item) => item.id !== latestSyncLog.id)]);
      }
      setErrorMessage('');
      return updatedPatient;
    } catch (error) {
      setErrorMessage(error.message || 'Gagal mengirim permintaan kontrol dipercepat');
      throw error;
    }
  }, [mergePatientIntoState]);

  const handleRespondExpeditedControl = useCallback(async (patientId, payload) => {
    try {
      const response = await respondExpeditedControlRequest(patientId, payload);
      const { latestSyncLog, ...updatedPatient } = response;
      mergePatientIntoState(updatedPatient);
      if (latestSyncLog) {
        setSyncLog((current) => [normalizeSyncLog(latestSyncLog), ...current.filter((item) => item.id !== latestSyncLog.id)]);
      }
      setErrorMessage('');
      return updatedPatient;
    } catch (error) {
      setErrorMessage(error.message || 'Gagal memproses permintaan kontrol dipercepat');
      throw error;
    }
  }, [mergePatientIntoState]);

  const handleUpdateSelfCheckDraft = useCallback(async (patientId, payload) => {
    try {
      const response = await updatePatientSelfCheckDraftRequest(patientId, payload);
      const { latestSyncLog, ...updatedPatient } = response;
      mergePatientIntoState(updatedPatient);
      if (latestSyncLog) {
        setSyncLog((current) => [normalizeSyncLog(latestSyncLog), ...current.filter((item) => item.id !== latestSyncLog.id)]);
      }
      setErrorMessage('');
      return updatedPatient;
    } catch (error) {
      setErrorMessage(error.message || 'Gagal menyimpan draft check-in mandiri');
      throw error;
    }
  }, [mergePatientIntoState]);

  const handleMarkPatientBackendAlertsRead = useCallback(async (patientId, payload) => {
    const notificationState = await markPatientBackendAlertsReadRequest(patientId, payload);
    setPatientNotificationState(notificationState);
    return notificationState;
  }, []);

  const handleMarkWorkflowNotificationsRead = useCallback(async (payload) => {
    const notificationState = await markWorkflowNotificationsReadRequest(payload);
    const readSignatures = new Set(notificationState.readSignatures || []);
    setWorkflowNotificationState(notificationState);
    setWorkflowNotifications((current) => current.map((item) => ({
      ...item,
      read: readSignatures.has(item.signature),
    })));
    return notificationState;
  }, []);

  const handleResolveAlert = async (id, resolutionNote) => {
    try {
      await reloadAfterMutation(() => resolveAlertRequest(id, resolutionNote));
    } catch (error) {
      setErrorMessage(error.message || 'Gagal menyelesaikan alert');
      throw error;
    }
  };

  const isClinicalUnitAdmin = ['rs', 'puskesmas'].includes(session?.user?.role)
    && session?.user?.profileSettings?.isUnitAdmin === true;
  const canAccessAdminPanel = ['superadmin', 'admin'].includes(session?.user?.role) || isClinicalUnitAdmin;
  const canAccessAuditLogs = ['superadmin', 'admin'].includes(session?.user?.role);

  const loadUsers = useCallback(async (filters) => {
    const nextFilters = filters || adminUserFilters;

    if (!canAccessAdminPanel) {
      setUsers([]);
      setUserListMeta(defaultUserListMeta);
      return;
    }

    setIsUsersLoading(true);

    try {
      const userRows = await fetchUsersRequest(nextFilters);
      setUsers(userRows.items || []);
      setUserListMeta(userRows.meta || defaultUserListMeta);
      setUserError('');
    } catch (error) {
      setUserError(error.message || 'Gagal memuat daftar pengguna');
    } finally {
      setIsUsersLoading(false);
    }
  }, [adminUserFilters, canAccessAdminPanel]);

  const loadAuditLogs = useCallback(async (filters) => {
    const nextFilters = filters || auditLogFilters;

    if (!canAccessAuditLogs) {
      setAuditLogs([]);
      setAuditLogMeta(defaultAuditLogMeta);
      return;
    }

    setIsAuditLogsLoading(true);

    try {
      const auditRows = await fetchAuditLogsRequest(nextFilters);
      setAuditLogs(auditRows.items || []);
      setAuditLogMeta(auditRows.meta || defaultAuditLogMeta);
      setUserError('');
    } catch (error) {
      setUserError(error.message || 'Gagal memuat log audit');
    } finally {
      setIsAuditLogsLoading(false);
    }
  }, [auditLogFilters, canAccessAuditLogs]);

  const loadAdminData = useCallback(async (filters, options = {}) => {
    const { includeAuditLogs = false, auditFilters = auditLogFilters } = options;
    const nextFilters = filters || adminUserFilters;

    if (!canAccessAdminPanel) {
      setUsers([]);
      setUserListMeta(defaultUserListMeta);
      setAuditLogs([]);
      setAuditLogMeta(defaultAuditLogMeta);
      return;
    }

    try {
      await Promise.all([
        loadUsers(nextFilters),
        includeAuditLogs && canAccessAuditLogs ? loadAuditLogs(auditFilters) : Promise.resolve(),
      ]);
    } catch {
    }
  }, [adminUserFilters, auditLogFilters, canAccessAdminPanel, canAccessAuditLogs, loadAuditLogs, loadUsers]);

  const refreshAdminPanel = useCallback(() => {
    return loadAdminData(adminUserFilters, {
      includeAuditLogs: canAccessAuditLogs,
      auditFilters: auditLogFilters,
    });
  }, [adminUserFilters, auditLogFilters, canAccessAuditLogs, loadAdminData]);

  useEffect(() => {
    if (activeTab === 'ADMIN') {
      void loadUsers(adminUserFilters);
    }
  }, [activeTab, adminUserFilters, loadUsers]);

  useEffect(() => {
    if (activeTab === 'ADMIN' && canAccessAuditLogs) {
      void loadAuditLogs(auditLogFilters);
    }
  }, [activeTab, auditLogFilters, canAccessAuditLogs, loadAuditLogs]);

  const handleLogin = async (credentials) => {
    setIsAuthenticating(true);
    setAuthError('');

    try {
      const nextSession = await loginRequest(credentials);
      const expectedRole = getRestrictedRoleFromBranding(appBranding);
      const actualRole = String(nextSession?.user?.role || '').toLowerCase();

      if (expectedRole && actualRole !== expectedRole) {
        await logoutRequest();
        throw new Error(getRoleRestrictionMessage(expectedRole));
      }

      setSession(nextSession);
      setErrorMessage('');
    } catch (error) {
      setAuthError(error.message || 'Gagal login ke backend STC');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleChangePassword = async (payload) => {
    setIsChangingPassword(true);
    setAuthError('');

    try {
      const nextSession = await changePasswordRequest(payload);
      setSession(nextSession);
      setErrorMessage('');
    } catch (error) {
      setAuthError(error.message || 'Gagal mengganti password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleCreateUser = async (payload) => {
    try {
      const createdUser = await createUserRequest(payload);
      await refreshAdminPanel();
      setUserError('');
      return createdUser;
    } catch (error) {
      setUserError(error.message || 'Gagal membuat user baru');
      throw error;
    }
  };

  const handleImportUsers = async (payload) => {
    try {
      const result = await importUsersRequest(payload);
      await refreshAdminPanel();
      setUserError('');
      return result;
    } catch (error) {
      setUserError(error.message || 'Gagal mengimpor user dari CSV');
      throw error;
    }
  };

  const handleUpdateUser = async (userId, payload) => {
    try {
      const updatedUser = await updateUserRequest(userId, payload);
      await refreshAdminPanel();
      setUserError('');
      if (session?.user?.id === updatedUser.id) {
        setSession((prev) => prev ? { ...prev, user: { ...prev.user, ...updatedUser } } : prev);
      }
      return updatedUser;
    } catch (error) {
      setUserError(error.message || 'Gagal memperbarui user');
      throw error;
    }
  };

  const handleUpdateOwnProfile = async (payload) => {
    const updatedUser = await updateOwnProfileRequest(payload);
    setSession((prev) => prev ? { ...prev, user: { ...prev.user, ...updatedUser } } : prev);
    return updatedUser;
  };

  const handleDeleteUser = async (userId) => {
    try {
      await deleteUserRequest(userId);
      await refreshAdminPanel();
      setUserError('');
    } catch (error) {
      setUserError(error.message || 'Gagal menghapus user');
      throw error;
    }
  };

  const handleLogout = async () => {
    await logoutRequest();
    clearAuthenticatedState();
    setAuthError('');
  };

  const tabConfig = [
     { id: 'RS', icon: Stethoscope, label: 'Modul 1: RS (Discharge Planning)', activeClasses: 'border-blue-500 text-blue-700 font-bold bg-blue-50/50', iconActive: 'text-blue-600' },
    { id: 'PUSKESMAS', icon: Activity, label: 'Modul 2: Puskesmas', activeClasses: 'border-teal-500 text-teal-700 font-bold bg-teal-50/50', iconActive: 'text-teal-600' },
     { id: 'KADER', icon: Home, label: 'Modul 3: Kader (Seluler)', activeClasses: 'border-emerald-500 text-emerald-700 font-bold bg-emerald-50/50', iconActive: 'text-emerald-600' },
     { id: 'PASIEN', icon: Smartphone, label: 'Modul 4: Pasien (Seluler)', activeClasses: 'border-indigo-500 text-indigo-700 font-bold bg-indigo-50/50', iconActive: 'text-indigo-600' },
    { id: 'WORKFLOW', icon: Layers, label: 'Workflow & Integrasi', activeClasses: 'border-purple-500 text-purple-700 font-bold bg-purple-50/50', iconActive: 'text-purple-600' },
     { id: 'ADMIN', icon: Users, label: 'Admin Pengguna', activeClasses: 'border-slate-500 text-slate-700 font-bold bg-slate-50/80', iconActive: 'text-slate-700' },
  ];

  const allowedTabs = canAccessAdminPanel
    ? [...new Set([...(roleTabAccess[session?.user?.role] || ['PASIEN']), 'ADMIN'])]
    : (roleTabAccess[session?.user?.role] || ['PASIEN']);
  const visibleTabs = tabConfig.filter((tab) => allowedTabs.includes(tab.id));

  const role = session?.user?.role || '';
  const rsSubmenuTabConfig = [
    { id: 'RS_dashboard', subId: 'dashboard', parentTab: 'RS', icon: BarChart3, label: 'Dasbor', activeClasses: 'border-blue-500 text-blue-700 font-bold bg-blue-50/50', iconActive: 'text-blue-600' },
    { id: 'RS_form', subId: 'form', parentTab: 'RS', icon: FileText, label: 'Form E-Discharge Planning', activeClasses: 'border-blue-500 text-blue-700 font-bold bg-blue-50/50', iconActive: 'text-blue-600' },
    { id: 'RS_list', subId: 'list', parentTab: 'RS', icon: ClipboardList, label: 'Daftar Pasien/Discharge', activeClasses: 'border-blue-500 text-blue-700 font-bold bg-blue-50/50', iconActive: 'text-blue-600' },
    { id: 'RS_referrals', subId: 'referrals', parentTab: 'RS', icon: ArrowRightLeft, label: 'Antrean Rujukan', activeClasses: 'border-blue-500 text-blue-700 font-bold bg-blue-50/50', iconActive: 'text-blue-600' },
    { id: 'RS_reports', subId: 'reports', parentTab: 'RS', icon: Printer, label: 'Laporan', activeClasses: 'border-blue-500 text-blue-700 font-bold bg-blue-50/50', iconActive: 'text-blue-600' },
    { id: 'RS_settings', subId: 'settings', parentTab: 'RS', icon: User, label: 'Pengaturan Profil', activeClasses: 'border-blue-500 text-blue-700 font-bold bg-blue-50/50', iconActive: 'text-blue-600' },
  ];
  const puskesmasSubmenuTabConfig = [
    { id: 'PKM_dashboard', subId: 'dashboard', parentTab: 'PUSKESMAS', icon: Activity, label: 'Dasbor', activeClasses: 'border-teal-500 text-teal-700 font-bold bg-teal-50/50', iconActive: 'text-teal-600' },
    { id: 'PKM_patients', subId: 'patients', parentTab: 'PUSKESMAS', icon: PhoneOutgoing, label: 'Pasien & Tindak Lanjut', activeClasses: 'border-teal-500 text-teal-700 font-bold bg-teal-50/50', iconActive: 'text-teal-600' },
    { id: 'PKM_alerts', subId: 'alerts', parentTab: 'PUSKESMAS', icon: AlertTriangle, label: 'Alert & Rujukan', activeClasses: 'border-teal-500 text-teal-700 font-bold bg-teal-50/50', iconActive: 'text-teal-600' },
    { id: 'PKM_referrals', subId: 'referrals', parentTab: 'PUSKESMAS', icon: ArrowRight, label: 'Rujukan RS', activeClasses: 'border-teal-500 text-teal-700 font-bold bg-teal-50/50', iconActive: 'text-teal-600' },
    { id: 'PKM_reports', subId: 'reports', parentTab: 'PUSKESMAS', icon: FileText, label: 'Laporan', activeClasses: 'border-teal-500 text-teal-700 font-bold bg-teal-50/50', iconActive: 'text-teal-600' },
    { id: 'PKM_settings', subId: 'settings', parentTab: 'PUSKESMAS', icon: User, label: 'Pengaturan Profil', activeClasses: 'border-teal-500 text-teal-700 font-bold bg-teal-50/50', iconActive: 'text-teal-600' },
  ];
  const adminTab = tabConfig.find((t) => t.id === 'ADMIN');
  const effectiveVisibleTabs = (() => {
    if (role === 'rs') {
      return canAccessAdminPanel && adminTab ? [...rsSubmenuTabConfig, adminTab] : rsSubmenuTabConfig;
    }
    if (role === 'puskesmas') {
      return canAccessAdminPanel && adminTab ? [...puskesmasSubmenuTabConfig, adminTab] : puskesmasSubmenuTabConfig;
    }
    return visibleTabs;
  })();
  const isTabActive = (tab) => {
    if (tab.parentTab === 'RS') return activeTab === 'RS' && rsSubmenu === tab.subId;
    if (tab.parentTab === 'PUSKESMAS') return activeTab === 'PUSKESMAS' && puskesmasSubmenu === tab.subId;
    return activeTab === tab.id;
  };
  const handleTabClick = (tab) => {
    if (tab.parentTab === 'RS') {
      setActiveTab('RS');
      setRsSubmenu(tab.subId);
    } else if (tab.parentTab === 'PUSKESMAS') {
      setActiveTab('PUSKESMAS');
      setPuskesmasSubmenu(tab.subId);
    } else {
      setActiveTab(tab.id);
    }
  };
  const isRsOrPuskesmasRole = role === 'rs' || role === 'puskesmas';
  const useMobileAppShell = ['kader', 'pasien'].includes(session?.user?.role || '') && viewportWidth < 1024;

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    const brandingByContext = {
      PASIEN: { title: 'MySTC', iconHref: '/favicon_pasien.png' },
      KADER: { title: 'STC Kader', iconHref: '/favicon_kader.png' },
      default: { title: 'STC System', iconHref: '/favicon_pasien.png' },
    };

    const role = String(session?.user?.role || '').toLowerCase();
    const branding = activeTab === 'KADER' || role === 'kader'
      ? brandingByContext.KADER
      : activeTab === 'PASIEN' || role === 'pasien'
        ? brandingByContext.PASIEN
        : brandingByContext.default;

    document.title = branding.title;

    let faviconLink = document.querySelector("link[rel='icon']");
    if (!faviconLink) {
      faviconLink = document.createElement('link');
      faviconLink.setAttribute('rel', 'icon');
      document.head.appendChild(faviconLink);
    }

    faviconLink.setAttribute('type', 'image/png');
    faviconLink.setAttribute('href', branding.iconHref);
  }, [activeTab, session?.user?.role]);

  useEffect(() => {
    if (!allowedTabs.includes(activeTab)) {
      setActiveTab(allowedTabs[0]);
    }
  }, [activeTab, allowedTabs]);

  if (!session?.accessToken) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        isAuthenticating={isAuthenticating}
        errorMessage={authError}
        audienceLabel={appBranding.audienceLabel}
        appTitle={appBranding.appTitle}
      />
    );
  }

  if (session.user?.mustChangePassword) {
    return (
      <ForcePasswordChangeScreen
        user={session.user}
        onSubmit={handleChangePassword}
        isSubmitting={isChangingPassword}
        errorMessage={authError}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800">
      {!useMobileAppShell && (
        <>
          <header className="bg-gradient-to-r from-teal-800 to-teal-600 text-white p-4 shadow-lg z-20">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white p-2 rounded-lg text-teal-700 shadow-sm">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl font-extrabold tracking-tight">STC System</h1>
                  <p className="text-xs text-teal-100 font-medium">Subang Transisi Care - Full Architecture</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-sm font-medium bg-teal-900/30 px-3 py-1.5 rounded-full hidden sm:block">
                  {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
                <div className="hidden md:flex flex-col text-right">
                  <span className="text-xs text-teal-100">{session.user?.role || 'admin'}</span>
                  <span className="text-sm font-bold">{session.user?.displayName || session.user?.username}</span>
                  {session.user?.profileSettings?.unitName && (
                    <span className="text-xs text-teal-100">{session.user.profileSettings.unitName}</span>
                  )}
                </div>
                <button onClick={handleLogout} className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-sm font-bold transition-colors">
                  <LogOut className="w-4 h-4" /> Keluar
                </button>
              </div>
            </div>
          </header>

          <nav className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-10">
            <div className={isRsOrPuskesmasRole ? 'w-full flex overflow-x-auto scrollbar-hide' : 'max-w-7xl mx-auto flex overflow-x-auto scrollbar-hide'}>
              {effectiveVisibleTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => handleTabClick(tab)}
                  className={`flex-1 flex items-center justify-center border-b-4 transition-all ${
                    isRsOrPuskesmasRole ? 'py-3 px-3 gap-1.5 text-xs' : 'py-4 px-4 gap-2 min-w-[160px]'
                  } ${
                    isTabActive(tab)
                      ? tab.activeClasses
                      : 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                  }`}
                >
                  <span className="relative inline-flex shrink-0">
                    <tab.icon className={`${isRsOrPuskesmasRole ? 'w-4 h-4' : 'w-5 h-5'} ${isTabActive(tab) ? tab.iconActive : ''}`} />
                    {tab.id === 'PASIEN' && patientUnreadBackendAlertCount > 0 && (
                      <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-rose-500 px-1.5 py-0.5 text-xs font-bold leading-none text-white">
                        {patientUnreadBackendAlertCount > 9 ? '9+' : patientUnreadBackendAlertCount}
                      </span>
                    )}
                  </span>
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
              ))}
            </div>
          </nav>
        </>
      )}

      <main className={useMobileAppShell ? 'flex-1 w-full' : isRsOrPuskesmasRole ? 'flex-1 p-4 sm:p-6 w-full' : 'flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full'}>
        {errorMessage && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="font-bold text-sm">Backend belum sinkron</p>
              <p className="text-sm">{errorMessage}</p>
            </div>
            <button onClick={loadDashboard} className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-700 transition-colors">
              Coba Lagi
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-12 text-center">
            <RefreshCw className="w-8 h-8 text-teal-600 animate-spin mx-auto mb-3" />
            <p className="font-bold text-slate-800">Sinkronisasi data STC dari backend...</p>
            <p className="text-sm text-slate-500 mt-1">Menyiapkan pasien, alert, workflow, dan log integrasi.</p>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-12 text-center">
                <RefreshCw className="w-8 h-8 text-teal-600 animate-spin mx-auto mb-3" />
                <p className="font-bold text-slate-800">Memuat modul aktif...</p>
                <p className="text-sm text-slate-500 mt-1">Chunk frontend dimuat sesuai tab yang dibuka.</p>
              </div>
            }
          >
            <>
              {activeTab === 'RS' && <ModulRS onDischarge={handleDischarge} patients={patients} syncLog={syncLog} currentUser={session.user} onUpdateOwnProfile={handleUpdateOwnProfile} externalSubmenu={role === 'rs' ? rsSubmenu : undefined} onExternalSubmenuChange={role === 'rs' ? setRsSubmenu : undefined} hideSubmenuGrid={role === 'rs'} onUpdateWorkflowStatus={(patientId, payload) => reloadAfterMutation(() => updatePatientWorkflowStatusRequest(patientId, payload))} onUpdateSyncLogStatus={(logId, payload) => reloadAfterMutation(() => updateSyncLogStatusRequest(logId, payload))} />}
              {activeTab === 'PUSKESMAS' && <ModulPuskesmas patients={patients} alerts={alerts} resolveAlert={handleResolveAlert} syncLog={syncLog} evaluateHealthData={handleEvaluatePatient} currentUser={session.user} assignableKaders={assignableKaders} onUpdateOwnProfile={handleUpdateOwnProfile} externalSubmenu={role === 'puskesmas' ? puskesmasSubmenu : undefined} onExternalSubmenuChange={role === 'puskesmas' ? setPuskesmasSubmenu : undefined} hideSubmenuGrid={role === 'puskesmas'} onUpdateWorkflowStatus={(patientId, payload) => reloadAfterMutation(() => updatePatientWorkflowStatusRequest(patientId, payload))} onUpdateKaderAssignment={(patientId, payload) => reloadAfterMutation(() => updatePatientKaderAssignmentRequest(patientId, payload))} onAddTherapyChange={handleAddPatientTherapyChange} onUpdatePuskesmasMedication={handleUpdatePatientMedicationCatalogEntry} onStopPuskesmasMedication={handleStopPatientMedicationCatalogEntry} onReactivatePuskesmasMedication={handleReactivatePatientMedicationCatalogEntry} onRespondExpeditedControl={handleRespondExpeditedControl} onUpdateSyncLogStatus={(logId, payload) => reloadAfterMutation(() => updateSyncLogStatusRequest(logId, payload))} />}
              {activeTab === 'KADER' && <ModulKader patients={patients} alerts={alerts} syncLog={syncLog} currentUser={session.user} evaluateHealthData={handleEvaluatePatient} onUpdateVisitStatus={(patientId, payload) => reloadAfterMutation(() => updatePatientKaderVisitStatusRequest(patientId, payload))} onRequestExpeditedControl={handleRequestExpeditedControl} onLogout={handleLogout} />}
              {activeTab === 'PASIEN' && <ModulPasien patients={patients} alerts={alerts} syncLog={syncLog} selfCheckEntries={selfCheckEntries} patientNotificationState={patientNotificationState} currentUser={session.user} liveConnectionStatus={patientLiveConnectionStatus} liveConnectionUpdatedAtLabel={patientLiveLastEventAtLabel} evaluateHealthData={handleEvaluatePatient} onUpdateMedicationTracker={handleUpdateMedicationTracker} onUpdateSelfCheckDraft={handleUpdateSelfCheckDraft} onMarkBackendAlertsRead={handleMarkPatientBackendAlertsRead} onUnreadBackendAlertsChange={setPatientUnreadBackendAlertCount} onRequestExpeditedControl={handleRequestExpeditedControl} onLogout={handleLogout} />}
              {activeTab === 'WORKFLOW' && <ModulWorkflow syncLog={syncLog} alerts={alerts} patients={patients} workflowSteps={workflowSteps} workflowNotifications={workflowNotifications} workflowNotificationState={workflowNotificationState} liveConnectionStatus={workflowLiveConnectionStatus} liveConnectionUpdatedAtLabel={workflowLiveLastEventAtLabel} onViewportChange={setIsWorkflowPanelInViewport} onMarkWorkflowNotificationsRead={handleMarkWorkflowNotificationsRead} />}
              {activeTab === 'ADMIN' && (
                <ModulAdminUser
                  users={users}
                  patients={patients}
                  auditLogs={auditLogs}
                  currentUser={session.user}
                  canAccessAuditLogs={canAccessAuditLogs}
                  isLoading={isUsersLoading}
                  isAuditLogsLoading={isAuditLogsLoading}
                  errorMessage={userError}
                  userFilters={adminUserFilters}
                  userMeta={userListMeta}
                  auditLogFilters={auditLogFilters}
                  auditLogMeta={auditLogMeta}
                  onRefresh={refreshAdminPanel}
                  onUserFiltersChange={setAdminUserFilters}
                  onAuditLogFiltersChange={setAuditLogFilters}
                  onCreateUser={handleCreateUser}
                  onImportUsers={handleImportUsers}
                  onUpdateUser={handleUpdateUser}
                  onDeleteUser={handleDeleteUser}
                  onUpdateOwnProfile={handleUpdateOwnProfile}
                />
              )}
            </>
          </Suspense>
        )}
      </main>
    </div>
  );
}
