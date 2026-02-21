import styles from './CategoryFilter.module.css';

export default function CategoryFilter({ categories, active, onChange }) {
  return (
    <nav className={styles.filter}>
      <button
        className={`${styles.btn} ${active === null ? styles.active : ''}`}
        onClick={() => onChange(null)}
      >
        Alles
      </button>
      {categories.map(cat => (
        <button
          key={cat.id}
          className={`${styles.btn} ${active === cat.slug ? styles.active : ''}`}
          onClick={() => onChange(cat.slug)}
        >
          {cat.name}
        </button>
      ))}
    </nav>
  );
}
