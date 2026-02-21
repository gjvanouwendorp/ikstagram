import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchPosts } from '../api/posts.js';
import { fetchCategories } from '../api/categories.js';
import PostCard from '../components/PostCard.jsx';
import PostModal from '../components/PostModal.jsx';
import CategoryFilter from '../components/CategoryFilter.jsx';
import styles from './Feed.module.css';

export default function Feed() {
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPostId, setSelectedPostId] = useState(null);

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
        <h1 className={styles.logo}>@interactioncoder</h1>
        <h3 className={styles.subtitle}>- Life after Insta -</h3>
        <h2 className={styles.title}>Interaction design // Creative coding // Lecturer-researcher at Fontys ICT <br/> Opel Kadett B Restomod (work-in-progress) // DIY Projects</h2>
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
              <button
                key={post.id}
                type="button"
                className={styles.gridItem}
                onClick={() => setSelectedPostId(post.id)}
              >
                <PostCard post={post} />
              </button>
            ))}
            {posts.length === 0 && (
              <p className={styles.empty}>Geen posts gevonden.</p>
            )}
          </div>
        )}
      </div>

      {selectedPostId !== null && (
        <PostModal
          postId={selectedPostId}
          onClose={() => setSelectedPostId(null)}
          onCategoryChange={setActiveCategory}
        />
      )}
    </div>
  );
}
