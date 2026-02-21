const BASE = '/api/admin';

function authHeader() {
  const token = localStorage.getItem('adminToken');
  return { Authorization: `Bearer ${token}` };
}

export async function fetchAllPosts() {
  const res = await fetch(`${BASE}/posts`, { headers: authHeader() });
  if (!res.ok) throw new Error('Posts ophalen mislukt');
  return res.json();
}

export async function createPost(data) {
  const res = await fetch(`${BASE}/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Post aanmaken mislukt');
  return res.json();
}

export async function updatePost(id, data) {
  const res = await fetch(`${BASE}/posts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Post bijwerken mislukt');
  return res.json();
}

export async function deletePost(id) {
  const res = await fetch(`${BASE}/posts/${id}`, {
    method: 'DELETE',
    headers: authHeader(),
  });
  if (!res.ok) throw new Error('Post verwijderen mislukt');
}

export async function uploadMedia(postId, file, sortOrder = 0) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('post_id', postId);
  formData.append('sort_order', sortOrder);

  const res = await fetch(`${BASE}/media`, {
    method: 'POST',
    headers: authHeader(),
    body: formData,
  });
  if (!res.ok) throw new Error('Upload mislukt');
  return res.json();
}

export async function deleteMedia(id) {
  const res = await fetch(`${BASE}/media/${id}`, {
    method: 'DELETE',
    headers: authHeader(),
  });
  if (!res.ok) throw new Error('Media verwijderen mislukt');
}

export async function reorderMedia(id, sortOrder) {
  const res = await fetch(`${BASE}/media/${id}/order`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify({ sort_order: sortOrder }),
  });
  if (!res.ok) throw new Error('Volgorde aanpassen mislukt');
}

export async function fetchAdminCategories() {
  const res = await fetch(`${BASE}/categories`, { headers: authHeader() });
  if (!res.ok) throw new Error('Categorieën ophalen mislukt');
  return res.json();
}
