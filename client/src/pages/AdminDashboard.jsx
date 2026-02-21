import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchAllPosts,
  createPost,
  updatePost,
  deletePost,
  uploadMedia,
  deleteMedia,
  fetchAdminCategories,
} from '../api/admin.js';
import styles from './AdminDashboard.module.css';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [form, setForm] = useState({ caption: '', category_id: '', is_published: 1 });
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const [filterCategory, setFilterCategory] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const [p, c] = await Promise.all([fetchAllPosts(), fetchAdminCategories()]);
      setPosts(p);
      setCategories(c);
    } catch {
      setStatus('Laden mislukt');
    }
  }

  function logout() {
    localStorage.removeItem('adminToken');
    navigate('/admin/login');
  }

  function newPost() {
    setSelectedPost(null);
    setForm({ caption: '', category_id: '', is_published: 1 });
    setFiles([]);
    setStatus(null);
  }

  function editPost(post) {
    setSelectedPost(post);
    setForm({
      caption: post.caption,
      category_id: post.category_id ?? '',
      is_published: post.is_published,
    });
    setFiles([]);
    setStatus(null);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const data = {
        caption: form.caption,
        category_id: form.category_id || null,
        is_published: Number(form.is_published),
      };

      let post;
      if (selectedPost) {
        post = await updatePost(selectedPost.id, data);
        setStatus('Post opgeslagen.');
      } else {
        post = await createPost(data);
        setSelectedPost(post);
        setStatus('Post aangemaakt.');
      }

      // Upload eventuele bestanden
      for (let i = 0; i < files.length; i++) {
        await uploadMedia(post.id, files[i], i);
      }
      if (files.length > 0) setStatus('Post en media opgeslagen.');
      setFiles([]);
      await load();
    } catch (err) {
      setStatus(`Fout: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Post verwijderen?')) return;
    try {
      await deletePost(id);
      if (selectedPost?.id === id) newPost();
      await load();
    } catch {
      setStatus('Verwijderen mislukt');
    }
  }

  async function handleDeleteMedia(mediaId) {
    if (!confirm('Media verwijderen?')) return;
    try {
      await deleteMedia(mediaId);
      // Herlaad de geselecteerde post
      const updated = await (await fetch(`/api/posts/${selectedPost.id}`)).json();
      setSelectedPost(updated);
    } catch {
      setStatus('Media verwijderen mislukt');
    }
  }

  return (
    <div className={styles.layout}>
      {/* Zijbalk: lijst van posts */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <h1 className={styles.logo}>iksta</h1>
          <button onClick={logout} className={styles.logoutBtn}>Uitloggen</button>
        </div>
        <button onClick={newPost} className={styles.newBtn}>+ Nieuwe post</button>
        <select
          value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}
          className={styles.categoryFilter}
        >
          <option value="">Alles</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <ul className={styles.postList}>
          {posts.filter(p => !filterCategory || String(p.category_id) === filterCategory).map(p => (
            <li
              key={p.id}
              className={`${styles.postItem} ${selectedPost?.id === p.id ? styles.postItemActive : ''}`}
              onClick={() => editPost(p)}
            >
              {p.cover_filename && (
                <img
                  src={`/uploads/${p.cover_type === 'video' && p.cover_poster ? p.cover_poster : p.cover_filename}`}
                  alt=""
                  className={styles.postThumb}
                />
              )}
              <div className={styles.postMeta}>
                <span className={styles.postCaption}>{p.caption.slice(0, 60)}</span>
                <span className={`${styles.postBadge} ${p.is_published ? styles.published : styles.draft}`}>
                  {p.is_published ? 'gepubliceerd' : 'concept'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </aside>

      {/* Hoofdpaneel: formulier */}
      <main className={styles.main}>
        <form onSubmit={handleSave} className={styles.form}>
          <h2 className={styles.formTitle}>
            {selectedPost ? `Post #${selectedPost.id}` : 'Nieuwe post'}
          </h2>

          <label className={styles.label}>
            Categorie
            <select
              value={form.category_id}
              onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}
              className={styles.select}
            >
              <option value="">— geen —</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>

          <label className={styles.label}>
            Caption
            <textarea
              value={form.caption}
              onChange={e => setForm(f => ({ ...f, caption: e.target.value }))}
              className={styles.textarea}
              rows={6}
              required
            />
          </label>

          <label className={styles.label}>
            Status
            <select
              value={form.is_published}
              onChange={e => setForm(f => ({ ...f, is_published: Number(e.target.value) }))}
              className={styles.select}
            >
              <option value={1}>Gepubliceerd</option>
              <option value={0}>Concept</option>
            </select>
          </label>

          <label className={styles.label}>
            Media uploaden
            <input
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={e => setFiles(Array.from(e.target.files))}
              className={styles.fileInput}
            />
          </label>

          {status && <p className={styles.status}>{status}</p>}

          <div className={styles.actions}>
            <button type="submit" className={styles.saveBtn} disabled={saving}>
              {saving ? 'Opslaan…' : 'Opslaan'}
            </button>
            {selectedPost && (
              <button
                type="button"
                className={styles.deleteBtn}
                onClick={() => handleDelete(selectedPost.id)}
              >
                Verwijderen
              </button>
            )}
          </div>
        </form>

        {/* Huidige media van de geselecteerde post */}
        {selectedPost?.media?.length > 0 && (
          <div className={styles.mediaSection}>
            <h3 className={styles.mediaSectionTitle}>Media</h3>
            <div className={styles.mediaGrid}>
              {selectedPost.media.map(m => (
                <div key={m.id} className={styles.mediaItem}>
                  {m.type === 'photo' ? (
                    <img src={`/uploads/${m.filename}`} alt="" className={styles.mediaThumb} />
                  ) : (
                    <video src={`/uploads/${m.filename}`} className={styles.mediaThumb} muted />
                  )}
                  <button
                    onClick={() => handleDeleteMedia(m.id)}
                    className={styles.mediaDeleteBtn}
                    aria-label="Verwijderen"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
