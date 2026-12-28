const CHANNEL_PREFIX = 'school_cms_live_preview:';
const STORAGE_PREFIX = 'school_cms_preview_snapshot:';

export function createPreviewChannelId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getPreviewStorageKey(channelId) {
  return `${STORAGE_PREFIX}${channelId}`;
}

export function getPreviewChannelName(channelId) {
  return `${CHANNEL_PREFIX}${channelId}`;
}

export function savePreviewSnapshot(channelId, payload) {
  if (!channelId || typeof window === 'undefined') return;
  try {
    const data = {
      ...payload,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(getPreviewStorageKey(channelId), JSON.stringify(data));
    return data;
  } catch {
    return null;
  }
}

export function loadPreviewSnapshot(channelId) {
  if (!channelId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getPreviewStorageKey(channelId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function openPreviewChannel(channelId) {
  if (!channelId || typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  try {
    return new BroadcastChannel(getPreviewChannelName(channelId));
  } catch {
    return null;
  }
}

export function broadcastPreviewUpdate(channelId, payload) {
  const data = savePreviewSnapshot(channelId, payload) || {
    ...payload,
    updatedAt: Date.now(),
  };
  const ch = openPreviewChannel(channelId);
  if (ch) {
    try {
      ch.postMessage({ type: 'update', payload: data });
    } finally {
      ch.close();
    }
  }
  return data;
}

export function requestPreviewSnapshot(channelId) {
  const ch = openPreviewChannel(channelId);
  if (ch) {
    try {
      ch.postMessage({ type: 'request_snapshot' });
    } finally {
      ch.close();
    }
  }
}

export function subscribePreviewChannel(channelId, { onUpdate, onRequestSnapshot } = {}) {
  if (!channelId || typeof window === 'undefined') return () => {};

  const ch = openPreviewChannel(channelId);
  const handleChannelMessage = (event) => {
    const msg = event?.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'update' && msg.payload && onUpdate) {
      onUpdate(msg.payload);
    } else if (msg.type === 'request_snapshot' && onRequestSnapshot) {
      onRequestSnapshot();
    }
  };

  if (ch) {
    ch.addEventListener('message', handleChannelMessage);
  }

  const storageKey = getPreviewStorageKey(channelId);
  const handleStorage = (event) => {
    if (event.key !== storageKey || !event.newValue || !onUpdate) return;
    try {
      const parsed = JSON.parse(event.newValue);
      if (parsed && typeof parsed === 'object') {
        onUpdate(parsed);
      }
    } catch {
      // Ignore malformed storage payloads
    }
  };
  window.addEventListener('storage', handleStorage);

  return () => {
    if (ch) {
      ch.removeEventListener('message', handleChannelMessage);
      ch.close();
    }
    window.removeEventListener('storage', handleStorage);
  };
}
