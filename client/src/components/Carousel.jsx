import { useState, useCallback } from 'react';
import styles from './Carousel.module.css';

export default function Carousel({ media }) {
  const [index, setIndex] = useState(0);

  const prev = useCallback(() =>
    setIndex(i => (i - 1 + media.length) % media.length), [media.length]);
  const next = useCallback(() =>
    setIndex(i => (i + 1) % media.length), [media.length]);

  const current = media[index];

  return (
    <div className={styles.carousel}>
      <div className={styles.mediaWrap}>
        {current.type === 'photo' ? (
          <img
            src={`/uploads/${current.filename}`}
            alt=""
            className={styles.image}
          />
        ) : (
          <video
            src={`/uploads/${current.filename}`}
            poster={current.poster_filename ? `/uploads/${current.poster_filename}` : undefined}
            controls
            className={styles.video}
          />
        )}
      </div>

      {media.length > 1 && (
        <>
          <button className={`${styles.arrow} ${styles.arrowLeft}`} onClick={prev} aria-label="Vorige">
            ‹
          </button>
          <button className={`${styles.arrow} ${styles.arrowRight}`} onClick={next} aria-label="Volgende">
            ›
          </button>
          <div className={styles.dots} role="tablist">
            {media.map((_, i) => (
              <button
                key={i}
                role="tab"
                aria-selected={i === index}
                className={`${styles.dot} ${i === index ? styles.dotActive : ''}`}
                onClick={() => setIndex(i)}
                aria-label={`Media ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
