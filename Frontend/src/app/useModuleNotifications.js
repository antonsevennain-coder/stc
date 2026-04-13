import { useCallback, useEffect, useState } from 'react';

function createNotificationId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createTimestamp() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function useModuleNotifications({
  scopeAttribute,
  enableToasts = false,
  markAllReadOnOpen = false,
  maxHistory = 12,
  maxToasts = 4,
  toastDuration = 4200,
}) {
  const [notificationHistory, setNotificationHistory] = useState([]);
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [toastNotifications, setToastNotifications] = useState([]);

  const unreadNotificationCount = notificationHistory.filter((item) => !item.read).length;

  const dismissToast = useCallback((toastId) => {
    setToastNotifications((prev) => prev.filter((toast) => toast.id !== toastId));
  }, []);

  const pushToast = useCallback((message, tone = 'info', options = {}) => {
    if (!enableToasts || !message) {
      return;
    }

    const nextItem = {
      id: createNotificationId(),
      message,
      tone,
      createdAt: createTimestamp(),
      read: false,
      targetSubmenu: options.targetSubmenu || null,
      patientId: options.patientId ? String(options.patientId) : null,
    };

    setToastNotifications((prev) => [nextItem, ...prev].slice(0, maxToasts));
    setNotificationHistory((prev) => [nextItem, ...prev].slice(0, maxHistory));

    window.setTimeout(() => {
      setToastNotifications((prev) => prev.filter((toast) => toast.id !== nextItem.id));
    }, toastDuration);
  }, [enableToasts, maxHistory, maxToasts, toastDuration]);

  const clearNotificationHistory = useCallback(() => {
    setNotificationHistory([]);
  }, []);

  const markNotificationRead = useCallback((notificationId) => {
    setNotificationHistory((prev) => prev.map((entry) => (
      entry.id === notificationId ? { ...entry, read: true } : entry
    )));
  }, []);

  useEffect(() => {
    if (!markAllReadOnOpen || !isNotificationCenterOpen) {
      return;
    }

    setNotificationHistory((prev) => prev.map((item) => ({ ...item, read: true })));
  }, [isNotificationCenterOpen, markAllReadOnOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest(`[data-${scopeAttribute}-notification-center]`)) {
        setIsNotificationCenterOpen(false);
      }
    };

    if (!isNotificationCenterOpen) {
      return undefined;
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isNotificationCenterOpen, scopeAttribute]);

  return {
    notificationHistory,
    setNotificationHistory,
    isNotificationCenterOpen,
    setIsNotificationCenterOpen,
    unreadNotificationCount,
    clearNotificationHistory,
    markNotificationRead,
    toastNotifications,
    dismissToast,
    pushToast,
  };
}