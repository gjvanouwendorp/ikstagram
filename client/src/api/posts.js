const BASE = '/api';

export async function fetchPosts(category) {
  const url = category ? `${BASE}/posts?category=${category}` : `${BASE}/posts`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Fout bij ophalen posts');
  return res.json();
}

export async function fetchPost(id) {
  const res = await fetch(`${BASE}/posts/${id}`);
  if (!res.ok) throw new Error('Post niet gevonden');
  return res.json();
}
