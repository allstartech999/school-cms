const API_BASE = '/api/v1';

export function getAuthToken(token) {
  if (token) return token;
  try {
    return localStorage.getItem('school_admin_token') || '';
  } catch {
    return '';
  }
}

export function authHeaders(token) {
  const t = getAuthToken(token);
  return t ? { 'X-Admin-Token': t, 'Authorization': `Bearer ${t}` } : {};
}

export async function fetchPosts(params = {}, token = null) {
  const query = new URLSearchParams(params).toString();
  const url = query ? `${API_BASE}/posts?${query}` : `${API_BASE}/posts`;
  const headers = token ? authHeaders(token) : undefined;
  const res = await fetch(url, headers ? { headers } : undefined);
  if (!res.ok) throw new Error('Failed to fetch posts');
  return res.json();
}

export async function fetchPost(idOrSlug) {
  const res = await fetch(`${API_BASE}/posts/${idOrSlug}`);
  if (!res.ok) throw new Error('Failed to fetch post');
  return res.json();
}

export async function fetchPages(params = {}) {
  const query = new URLSearchParams(params).toString();
  const url = query ? `${API_BASE}/pages?${query}` : `${API_BASE}/pages`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch pages');
  return res.json();
}

export async function fetchPage(slug) {
  const res = await fetch(`${API_BASE}/pages/${slug}`);
  if (!res.ok) throw new Error('Failed to fetch page');
  return res.json();
}

export async function fetchStats() {
  const res = await fetch(`${API_BASE}/stats`);
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

export async function fetchHomepageConfig() {
  const res = await fetch(`${API_BASE}/homepage`);
  if (!res.ok) throw new Error('Failed to fetch homepage configuration');
  return res.json();
}

export async function fetchMenu() {
  const res = await fetch(`${API_BASE}/menu`);
  if (!res.ok) throw new Error('Failed to fetch navigation menu');
  return res.json();
}

export async function adminLogin(password, username = 'admin') {
  const res = await fetch(`${API_BASE}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Login failed');
  }
  return res.json();
}

export async function adminVerify(token) {
  const res = await fetch(`${API_BASE}/admin/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
  });
  if (!res.ok) {
    return false;
  }
  return true;
}

export async function adminChangePassword(oldPassword, newPassword, token) {
  const res = await fetch(`${API_BASE}/admin/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to change password');
  }
  return res.json();
}

export async function fetchAdminStats(token) {
  const res = await fetch(`${API_BASE}/stats`, {
    headers: {
      ...authHeaders(token),
    },
  });
  if (!res.ok) throw new Error('Failed to fetch admin stats');
  return res.json();
}

export async function fetchMedia(limit = 60, offset = 0, q = '') {
  const params = new URLSearchParams({ limit: String(limit) });
  if (offset > 0) params.set('offset', String(offset));
  if (q) params.set('q', q);
  const res = await fetch(`${API_BASE}/media?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch media');
  return res.json();
}

export async function uploadMedia(formData, token) {
  const res = await fetch(`${API_BASE}/media/upload`, {
    method: 'POST',
    headers: {
      ...authHeaders(token),
    },
    body: formData,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to upload media');
  }
  return res.json();
}

export async function deleteMedia(id, token) {
  const res = await fetch(`${API_BASE}/media/${id}`, {
    method: 'DELETE',
    headers: {
      ...authHeaders(token),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to delete media');
  }
  return res.json();
}

export async function updateHomepageConfig(config, token) {
  const res = await fetch(`${API_BASE}/homepage`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(config),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to update homepage config');
  }
  return res.json();
}

export async function updateNavigationMenu(menu, token) {
  const res = await fetch(`${API_BASE}/menu`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(menu),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to update menu');
  }
  return res.json();
}

export async function resetNavigationMenu(token) {
  const res = await fetch(`${API_BASE}/menu/reset`, {
    method: 'POST',
    headers: {
      ...authHeaders(token),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to reset menu');
  }
  return res.json();
}

export async function createPost(postData, token) {
  const res = await fetch(`${API_BASE}/posts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(postData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to create post');
  }
  return res.json();
}

export async function updatePost(id, postData, token) {
  const res = await fetch(`${API_BASE}/posts/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(postData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to update post');
  }
  return res.json();
}

export async function deletePost(id, token) {
  const res = await fetch(`${API_BASE}/posts/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders(token) },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to delete post');
  }
  return res.json();
}

export async function fetchCategories() {
  const res = await fetch(`${API_BASE}/categories`);
  if (!res.ok) throw new Error('Failed to fetch categories');
  return res.json();
}

export async function createCategory(catData, token) {
  const res = await fetch(`${API_BASE}/categories`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(catData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to create category');
  }
  return res.json();
}

export async function updateCategory(id, catData, token) {
  const res = await fetch(`${API_BASE}/categories/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(catData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to update category');
  }
  return res.json();
}

export async function deleteCategory(id, token) {
  const res = await fetch(`${API_BASE}/categories/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders(token) },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to delete category');
  }
  return res.json();
}

export async function createPage(pageData, token) {
  const res = await fetch(`${API_BASE}/pages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(pageData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to create page');
  }
  return res.json();
}

export async function updatePage(id, pageData, token) {
  const res = await fetch(`${API_BASE}/pages/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(pageData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to update page');
  }
  return res.json();
}

export async function deletePage(id, token) {
  const res = await fetch(`${API_BASE}/pages/${id}`, {
    method: 'DELETE',
    headers: {
      ...authHeaders(token),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to delete page');
  }
  return res.json();
}

export async function agentCreateOrUpdatePage(pageData, agentKey) {
  if (!agentKey) throw new Error('Agent Key is required');
  const res = await fetch(`${API_BASE}/agent/pages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Agent-Key': agentKey,
    },
    body: JSON.stringify(pageData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to update page via agent');
  }
  return res.json();
}

// User Management APIs
export async function fetchUsers(token) {
  const res = await fetch(`${API_BASE}/users`, {
    headers: {
      ...authHeaders(token),
    },
  });
  if (res.status === 401) {
    const err = new Error('เซสชันผู้ดูแลระบบหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
    err.status = 401;
    throw err;
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to fetch users');
  }
  return res.json();
}

export async function createUser(userData, token) {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(userData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to create user');
  }
  return res.json();
}

export async function updateUser(id, userData, token) {
  const res = await fetch(`${API_BASE}/users/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(userData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to update user');
  }
  return res.json();
}

export async function deleteUser(id, token) {
  const res = await fetch(`${API_BASE}/users/${id}`, {
    method: 'DELETE',
    headers: {
      ...authHeaders(token),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to delete user');
  }
  return res.json();
}

// AI Agent API Key Management APIs
export async function fetchAgentKeys(token) {
  const res = await fetch(`${API_BASE}/agent-keys`, {
    headers: {
      ...authHeaders(token),
    },
  });
  if (res.status === 401) {
    const err = new Error('เซสชันผู้ดูแลระบบหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
    err.status = 401;
    throw err;
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to fetch agent keys');
  }
  return res.json();
}

export async function createAgentKey(keyData, token) {
  const res = await fetch(`${API_BASE}/agent-keys`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(keyData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to create agent key');
  }
  return res.json();
}

export async function updateAgentKey(id, keyData, token) {
  const res = await fetch(`${API_BASE}/agent-keys/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(keyData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to update agent key');
  }
  return res.json();
}

export async function deleteAgentKey(id, token) {
  const res = await fetch(`${API_BASE}/agent-keys/${id}`, {
    method: 'DELETE',
    headers: {
      ...authHeaders(token),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to delete agent key');
  }
  return res.json();
}

export async function toggleAgentKey(id, token) {
  const res = await fetch(`${API_BASE}/agent-keys/${id}/toggle`, {
    method: 'PUT',
    headers: {
      ...authHeaders(token),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to toggle agent key');
  }
  return res.json();
}

export async function fetchSiteSettings() {
  const res = await fetch(`${API_BASE}/settings`);
  if (!res.ok) throw new Error('Failed to fetch site settings');
  return res.json();
}

export async function updateSiteSettings(settings, authHeader = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...authHeader,
  };
  const res = await fetch(`${API_BASE}/settings`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(settings),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to update site settings');
  }
  const data = await res.json();
  return data.settings || data;
}

/**
 * Generate Next.js style optimized image URL
 */
export function getOptimizedImageUrl(src, { width, quality = 75, format } = {}) {
  if (!src || typeof src !== 'string') return '';
  if (src.endsWith('.svg') || src.startsWith('data:')) return src;
  if (src.startsWith('http://') || src.startsWith('https://')) return src;

  const params = new URLSearchParams();
  params.set('url', src);
  if (width && width > 0) params.set('w', String(Math.round(width)));
  if (quality && quality > 0) params.set('q', String(quality));
  if (format) params.set('format', format);

  return `/api/v1/images?${params.toString()}`;
}

// ==========================================
// Extensions & Storage Plugins APIs
// ==========================================

export async function fetchExtensions(token) {
  const headers = {};
  if (token) {
    headers['X-Admin-Token'] = token;
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}/extensions`, { headers });
  if (res.status === 401) throw new Error('เซสชันผู้ดูแลระบบหมดอายุ กรุณาออกจากระบบแล้วเข้าใหม่');
  if (!res.ok) throw new Error('Failed to fetch extensions');
  return res.json();
}

export async function fetchPublicExtensions() {
  const res = await fetch(`${API_BASE}/extensions/public`);
  if (!res.ok) throw new Error('Failed to fetch public extensions');
  return res.json();
}

export async function trackVisitor() {
  const res = await fetch(`${API_BASE}/visitors/track`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to track visitor');
  return res.json();
}

export async function fetchVisitorStats() {
  const res = await fetch(`${API_BASE}/visitors/stats`);
  if (!res.ok) throw new Error('Failed to fetch visitor stats');
  return res.json();
}

export async function installExtension(data, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['X-Admin-Token'] = token;
  const res = await fetch(`${API_BASE}/extensions/install`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to install extension');
  }
  return res.json();
}

export async function uninstallExtension(id, token) {
  const headers = {};
  if (token) headers['X-Admin-Token'] = token;
  const res = await fetch(`${API_BASE}/extensions/${id}/uninstall`, {
    method: 'POST',
    headers,
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to uninstall extension');
  }
  return res.json();
}

export async function toggleExtension(id, token) {
  const headers = {};
  if (token) headers['X-Admin-Token'] = token;
  const res = await fetch(`${API_BASE}/extensions/${id}/toggle`, {
    method: 'PUT',
    headers,
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to toggle extension');
  }
  return res.json();
}

export async function updateExtensionConfig(id, config, enabled, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['X-Admin-Token'] = token;
  const body = { config };
  if (typeof enabled === 'boolean') body.enabled = enabled;
  const res = await fetch(`${API_BASE}/extensions/${id}/config`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to update extension configuration');
  }
  return res.json();
}

export async function testExtension(id, config, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['X-Admin-Token'] = token;
  const res = await fetch(`${API_BASE}/extensions/${id}/test`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ config }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to test extension connection');
  }
  return res.json();
}

export async function fetchGoogleDriveStatus(token) {
  const headers = {};
  if (token) headers['X-Admin-Token'] = token;
  const res = await fetch(`${API_BASE}/extensions/google-drive/status`, { headers });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to fetch Google Drive status');
  }
  return res.json();
}

export async function fetchGoogleDriveOAuthURL(clientId, extId, token) {
  const headers = {};
  if (token) headers['X-Admin-Token'] = token;
  const params = new URLSearchParams();
  if (clientId) params.set('client_id', clientId);
  if (extId) params.set('ext_id', extId);
  // Pass current origin redirect URI
  const origin = window.location.origin;
  params.set('redirect_uri', `${origin}/api/v1/extensions/google-drive/oauth/callback`);
  const res = await fetch(`${API_BASE}/extensions/google-drive/oauth/url?${params.toString()}`, { headers });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to get Google OAuth URL');
  }
  return res.json();
}

export async function disconnectGoogleDrive(extId, token) {
  const headers = {};
  if (token) headers['X-Admin-Token'] = token;
  const params = new URLSearchParams();
  if (extId) params.set('ext_id', extId);
  const res = await fetch(`${API_BASE}/extensions/google-drive/disconnect?${params.toString()}`, {
    method: 'POST',
    headers,
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to disconnect Google Drive');
  }
  return res.json();
}

// ==========================================
// First-Run Setup Wizard APIs
// ==========================================

export async function fetchSetupStatus() {
  const res = await fetch(`${API_BASE}/setup/status`);
  if (!res.ok) throw new Error('Failed to fetch setup status');
  return res.json();
}

export async function uploadSetupLogo(file, setupToken = '') {
  const formData = new FormData();
  formData.append('file', file);
  const headers = {};
  if (setupToken) headers['X-Setup-Token'] = setupToken;
  const res = await fetch(`${API_BASE}/setup/upload-logo`, {
    method: 'POST',
    headers,
    body: formData,
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'อัปโหลดโลโก้ไม่สำเร็จ');
  }
  return res.json();
}

export async function completeSetup(payload, setupToken = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (setupToken) headers['X-Setup-Token'] = setupToken;
  const res = await fetch(`${API_BASE}/setup/complete`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'บันทึกการตั้งค่าเริ่มต้นไม่สำเร็จ');
  }
  return res.json();
}

// ==========================================
// Admin Backup Export & Import APIs
// ==========================================

export async function exportSchoolBackup(token) {
  const res = await fetch(`${API_BASE}/admin/backup/export`, {
    headers: { ...authHeaders(token) },
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'ส่งออกไฟล์สำรองข้อมูลไม่สำเร็จ');
  }
  return res.json();
}

export async function importSchoolBackup(bundle, mode = 'merge', token) {
  const res = await fetch(`${API_BASE}/admin/backup/import?mode=${encodeURIComponent(mode)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(bundle),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'นำเข้าข้อมูลสำรองไม่สำเร็จ');
  }
  return res.json();
}

// ==========================================
// System Update APIs (Version Check & Self-Update)
// ==========================================

export async function checkSystemUpdate(token, force = false) {
  const qs = force ? '?force=1' : '';
  const res = await fetch(`${API_BASE}/admin/update/check${qs}`, {
    headers: { ...authHeaders(token) },
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'ตรวจสอบเวอร์ชันไม่สำเร็จ');
  }
  return res.json();
}

export async function fetchSystemUpdateStatus(token) {
  const res = await fetch(`${API_BASE}/admin/update/status`, {
    headers: { ...authHeaders(token) },
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'ไม่สามารถอ่านสถานะการอัปเดตได้');
  }
  return res.json();
}

export async function applySystemUpdate(token) {
  const res = await fetch(`${API_BASE}/admin/update/apply`, {
    method: 'POST',
    headers: { ...authHeaders(token) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'อัปเดตระบบไม่สำเร็จ');
  }
  return data;
}





