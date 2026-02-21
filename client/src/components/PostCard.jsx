import styles from './PostCard.module.css';

export default function PostCard({ post }) {
  const isVideo = post.cover_type === 'video';
  // Bij video: toon poster als die beschikbaar is, anders de video-thumbnail
  const src = isVideo && post.cover_poster
    ? `/uploads/${post.cover_poster}`
    : post.cover_filename
      ? `/uploads/${post.cover_filename}`
      : null;

  return (
    <div className={styles.card}>
      {src ? (
        <img src={src} alt="" className={styles.image} loading="lazy" />
      ) : (
        <div className={styles.placeholder} />
      )}
      {post.media_count > 1 && (
        <span className={styles.multiIcon} aria-label="Meerdere media">⧉</span>
      )}
      {isVideo && (
        <span className={styles.videoIcon} aria-label="Video">▶</span>
      )}
    </div>
  );
}
