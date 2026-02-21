const BASE = '/api';

export async function fetchCategories() {
  const res = await fetch(`${BASE}/categories`);
  if (!res.ok) throw new Error('Fout bij ophalen categorieën');
  return res.json();
}
