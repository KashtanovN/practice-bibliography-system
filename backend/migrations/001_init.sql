CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reference_lists (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bibliographic_references (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_type VARCHAR(80) NOT NULL,
  standard VARCHAR(80) NOT NULL DEFAULT 'GOST_7_0_5_2008',
  title TEXT NOT NULL,
  authors TEXT,
  publication_year INTEGER,
  formatted_text TEXT NOT NULL,
  fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reference_list_items (
  list_id INTEGER NOT NULL REFERENCES reference_lists(id) ON DELETE CASCADE,
  reference_id INTEGER NOT NULL REFERENCES bibliographic_references(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (list_id, reference_id)
);

CREATE TABLE IF NOT EXISTS system_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  level VARCHAR(20) NOT NULL DEFAULT 'info',
  action VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address VARCHAR(80),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bibliographic_references_user_id ON bibliographic_references(user_id);
CREATE INDEX IF NOT EXISTS idx_bibliographic_references_source_type ON bibliographic_references(source_type);
CREATE INDEX IF NOT EXISTS idx_bibliographic_references_title ON bibliographic_references USING gin (to_tsvector('simple', title));
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_logs_user_id ON system_logs(user_id);

INSERT INTO users (email, name, password_hash)
VALUES ('admin@admin.com', 'admin', '$2b$10$TDrA7oLB/3ICVXcsf0oW.OhviAjpjcyvJzhOp12tqIuwWJvejee9e')
ON CONFLICT (email) DO NOTHING;
