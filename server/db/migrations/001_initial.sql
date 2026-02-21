-- Categorieën
CREATE TABLE IF NOT EXISTS categories (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug       VARCHAR(50)  NOT NULL UNIQUE,
  name       VARCHAR(100) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL DEFAULT 0
);

-- Standaardcategorieën
INSERT IGNORE INTO categories (slug, name, sort_order) VALUES
  ('kadett',  'Opel Kadett B',        0),
  ('klimmen', 'Klimmen & boulderen',  1),
  ('maker',   'Maker & creatieve tech', 2),
  ('overig',  'Overig',               3);

-- Posts
CREATE TABLE IF NOT EXISTS posts (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id  INT UNSIGNED DEFAULT NULL,
  caption      TEXT NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- Media
CREATE TABLE IF NOT EXISTS media (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  post_id         INT UNSIGNED NOT NULL,
  type            ENUM('photo', 'video') NOT NULL,
  filename        VARCHAR(255) NOT NULL,
  poster_filename VARCHAR(255) DEFAULT NULL,
  sort_order      TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

-- Commenters (toekomstige fase)
CREATE TABLE IF NOT EXISTS commenters (
  id                      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  handle                  VARCHAR(50)  NOT NULL UNIQUE,
  email_hash              CHAR(64)     NOT NULL UNIQUE,
  commenter_token         CHAR(64)     DEFAULT NULL,
  commenter_token_expires DATETIME     DEFAULT NULL
);

-- Comments (toekomstige fase)
CREATE TABLE IF NOT EXISTS comments (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  post_id      INT UNSIGNED NOT NULL,
  commenter_id INT UNSIGNED NOT NULL,
  body         TEXT NOT NULL,
  is_verified  TINYINT(1) NOT NULL DEFAULT 0,
  verify_token CHAR(64) DEFAULT NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id)      REFERENCES posts(id)      ON DELETE CASCADE,
  FOREIGN KEY (commenter_id) REFERENCES commenters(id) ON DELETE CASCADE
)
