import { useState, useEffect } from 'react';
import { fetchPost } from '../api/posts.js';
import Carousel from './Carousel.jsx';
import styles from './PostModal.module.css';

export default function PostModal({ postId, onClose, onCategoryChange }) {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPost(postId)
      .then(setPost)
      .catch(() => setError('Post niet gevonden'))
      .finally(() => setLoading(false));
  }, [postId]);

  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div className={styles.overlay} onClick={handleBackdropClick} role="dialog" aria-modal="true">
      <div className={styles.modal}>
        <button className={styles.close} onClick={onClose} aria-label="Sluiten">✕</button>

        {loading && <p className={styles.status}>Laden…</p>}
        {error && <p className={styles.status}>{error}</p>}

        {post && (
          <article className={styles.post}>
            {post.media.length > 0 && <Carousel media={post.media} />}
            <div className={styles.body}>
              <div className={styles.meta}>
                {post.category_name && (
                  <button
                    className={styles.category}
                    onClick={() => {
                      onClose();
                      onCategoryChange(post.category_slug);
                    }}
                  >
                    {post.category_name}
                  </button>
                )}
                <time className={styles.date} dateTime={post.created_at}>
                  {new Date(post.created_at).toLocaleDateString('nl-NL', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </time>
              </div>
              <p className={styles.caption}>{post.caption}</p>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
