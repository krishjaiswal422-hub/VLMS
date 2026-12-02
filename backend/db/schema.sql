-- Video Library Management System (VLMS) SQLite Schema
-- SRS Section 3.3.3 (Indexes for efficient SQL search) & Section 3.2.6 / Database Spec

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  user_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Administrator', 'Librarian', 'Member')),
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  is_blocked INTEGER NOT NULL DEFAULT 0 CHECK (is_blocked IN (0, 1))
);

CREATE TABLE IF NOT EXISTS categories (
  category_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS videos (
  video_id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  genre TEXT NOT NULL,
  language TEXT NOT NULL,
  director TEXT NOT NULL,
  release_year INTEGER NOT NULL,
  duration TEXT NOT NULL,
  thumbnail TEXT NOT NULL,
  file_path TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'Issued', 'Reserved')),
  FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE CASCADE
);

-- Indexes for SQL-based search (SRS 3.3.3)
CREATE INDEX IF NOT EXISTS idx_videos_title ON videos(title);
CREATE INDEX IF NOT EXISTS idx_videos_genre ON videos(genre);
CREATE INDEX IF NOT EXISTS idx_videos_language ON videos(language);
CREATE INDEX IF NOT EXISTS idx_videos_director ON videos(director);
CREATE INDEX IF NOT EXISTS idx_videos_release_year ON videos(release_year);
CREATE INDEX IF NOT EXISTS idx_videos_category_id ON videos(category_id);

-- Enforce unique title + release_year combination (SRS 3.2.6 / 3.3.1)
CREATE UNIQUE INDEX IF NOT EXISTS idx_videos_unique_title_year
  ON videos(LOWER(title), release_year);
