import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchPost } from '../api/posts.js';
import Carousel from '../components/Carousel.jsx';
import styles from './PostDetail.module.css';

export default function PostDetail() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPost(id)
      .then(setPost)
      .catch(() => setError('Post niet gevonden'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className={styles.status}>Laden…</p>;
  if (error)   return <p className={styles.status}>{error}</p>;

  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>← Terug</Link>

      <article className={styles.post}>
        {post.media.length > 0 && <Carousel media={post.media} />}

        <div className={styles.body}>
          <div className={styles.meta}>
            {post.category_name && (
              <Link
                to={`/?category=${post.category_slug}`}
                className={styles.category}
              >
                {post.category_name}
              </Link>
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
    </div>
  );
}
