import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchPosts } from '../api/posts.js';
import { fetchCategories } from '../api/categories.js';
import PostCard from '../components/PostCard.jsx';
import CategoryFilter from '../components/CategoryFilter.jsx';
import styles from './Feed.module.css';

export default function Feed() {
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCategories().then(setCategories).catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchPosts(activeCategory)
      .then(setPosts)
      .catch(() => setError('Posts laden mislukt'))
      .finally(() => setLoading(false));
  }, [activeCategory]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.logo}>iksta</h1>
        <Link to="/admin" className={styles.adminLink}>admin</Link>
      </header>

      <div className={styles.content}>
        <CategoryFilter
          categories={categories}
          active={activeCategory}
          onChange={setActiveCategory}
        />

        {loading && <p className={styles.status}>Laden…</p>}
        {error   && <p className={styles.status}>{error}</p>}

        {!loading && !error && (
          <div className={styles.grid}>
            {posts.map(post => (
              <Link key={post.id} to={`/posts/${post.id}`} className={styles.gridItem}>
                <PostCard post={post} />
              </Link>
            ))}
            {posts.length === 0 && (
              <p className={styles.empty}>Geen posts gevonden.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
