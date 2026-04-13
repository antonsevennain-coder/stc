const workflowSubscribers = new Map();

function getWorkflowKey(userId) {
  return String(Number(userId));
}

export function subscribeWorkflowLiveFeed(userId, listener) {
  const key = getWorkflowKey(userId);
  const listeners = workflowSubscribers.get(key) || new Set();
  listeners.add(listener);
  workflowSubscribers.set(key, listeners);

  return () => {
    const current = workflowSubscribers.get(key);
    if (!current) {
      return;
    }

    current.delete(listener);

    if (current.size === 0) {
      workflowSubscribers.delete(key);
    }
  };
}

export async function publishWorkflowLiveFeed(userId = null) {
  const listenerSets = userId == null
    ? Array.from(workflowSubscribers.values())
    : [workflowSubscribers.get(getWorkflowKey(userId)) || new Set()];

  const listeners = Array.from(new Set(listenerSets.flatMap((set) => Array.from(set))));
  await Promise.allSettled(listeners.map((listener) => Promise.resolve(listener())));
}