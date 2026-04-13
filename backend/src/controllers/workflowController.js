import { addAuditLog } from '../services/auditLogService.js';
import { getSyncLogs, updateSyncLogStatus } from '../services/syncLogService.js';
import { subscribeWorkflowLiveFeed } from '../services/workflowLiveFeedStreamService.js';
import { getWorkflowLiveFeed, getWorkflowSummary, markWorkflowNotificationsRead } from '../services/workflowService.js';
import { publishWorkflowLiveFeed } from '../services/workflowLiveFeedStreamService.js';

export async function getSyncLogsController(_req, res, next) {
  try {
    res.json(await getSyncLogs());
  } catch (error) {
    next(error);
  }
}

export async function getWorkflowController(_req, res, next) {
  try {
    res.json(await getWorkflowSummary(_req.user));
  } catch (error) {
    next(error);
  }
}

export async function getWorkflowLiveFeedController(req, res, next) {
  try {
    res.json(await getWorkflowLiveFeed(req.user, {
      afterAlertId: req.query.afterAlertId,
      afterSyncLogId: req.query.afterSyncLogId,
    }));
  } catch (error) {
    next(error);
  }
}

export async function streamWorkflowLiveFeedController(req, res, next) {
  const viewer = req.user;
  const cursorState = {
    afterAlertId: req.query.afterAlertId,
    afterSyncLogId: req.query.afterSyncLogId,
  };
  let lastReadSignatureState = '';

  const sendEvent = (eventName, payload) => {
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const pushDelta = async () => {
      const payload = await getWorkflowLiveFeed(viewer, cursorState);
      const nextReadSignatureState = JSON.stringify(payload.workflowNotificationState?.readSignatures || []);
      const hasDelta = payload.alerts.length > 0
        || payload.syncLogs.length > 0
        || nextReadSignatureState !== lastReadSignatureState;

      if (!hasDelta) {
        return;
      }

      sendEvent('workflow-live-feed', payload);
      cursorState.afterAlertId = payload.latestCursor.alertId;
      cursorState.afterSyncLogId = payload.latestCursor.syncLogId;
      lastReadSignatureState = nextReadSignatureState;
    };

    const initialPayload = await getWorkflowLiveFeed(viewer, cursorState);
    lastReadSignatureState = JSON.stringify(initialPayload.workflowNotificationState?.readSignatures || []);
    sendEvent('workflow-live-feed', initialPayload);
    cursorState.afterAlertId = initialPayload.latestCursor.alertId;
    cursorState.afterSyncLogId = initialPayload.latestCursor.syncLogId;

    const unsubscribe = subscribeWorkflowLiveFeed(viewer.sub, pushDelta);
    const keepAliveId = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAliveId);
      unsubscribe();
      res.end();
    });
  } catch (error) {
    next(error);
  }
}

export async function markWorkflowNotificationsReadController(req, res, next) {
  try {
    const notificationState = await markWorkflowNotificationsRead(req.body, req.user);
    await publishWorkflowLiveFeed(req.user.sub);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'workflow.notifications_read',
      entityType: 'workflow',
      entityId: String(req.user.sub),
      detail: `Notifikasi workflow ditandai dibaca (${notificationState.readSignatures.length} signature aktif).`,
    });
    res.json(notificationState);
  } catch (error) {
    next(error);
  }
}

export async function updateSyncLogStatusController(req, res, next) {
  try {
    const updatedLog = await updateSyncLogStatus(req.params.id, req.body, req.user);
    await publishWorkflowLiveFeed();
    res.json(updatedLog);
  } catch (error) {
    next(error);
  }
}