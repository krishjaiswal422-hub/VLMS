const fs = require('fs');
const path = require('path');
const config = require('../config');
const { getDatabase } = require('../db/database');
const { sanitizeString, isValidSearchText, isValidYear } = require('../utils/validators');

const MIME_BY_EXT = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.ogv': 'video/ogg'
};

/**
 * Safely resolves a local /uploads/... path within config.UPLOADS_DIR.
 */
function resolveMediaPath(filePath) {
  if (!filePath || typeof filePath !== 'string') {
    return null;
  }
  const trimmed = filePath.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return { isRemote: true, url: trimmed };
  }
  const normalized = trimmed.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized.startsWith('uploads/')) {
    return null;
  }
  const subPath = normalized.slice('uploads/'.length);
  const absPath = path.resolve(config.UPLOADS_DIR, subPath);
  const uploadsPrefix = config.UPLOADS_DIR.endsWith(path.sep)
    ? config.UPLOADS_DIR
    : config.UPLOADS_DIR + path.sep;

  if (!absPath.startsWith(uploadsPrefix)) {
    return null;
  }
  return { isRemote: false, absPath };
}

/**
 * Shared SQL projection for video records with category name.
 */
const VIDEO_SELECT_SQL = `
  SELECT
    v.video_id,
    v.title,
    v.description,
    v.category_id,
    c.name AS category_name,
    v.genre,
    v.language,
    v.director,
    v.release_year,
    v.duration,
    v.thumbnail,
    v.file_path,
    v.status
  FROM videos v
  JOIN categories c ON v.category_id = c.category_id
`;

/**
 * GET /api/videos/dashboard - Videos displayed as cards on Dashboard (SRS 3.3.4)
 */
function getDashboardVideos(req, res) {
  try {
    const db = getDatabase();
    const videos = db.prepare(`${VIDEO_SELECT_SQL} ORDER BY v.video_id ASC`).all();
    return res.json({ videos });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_RETRIEVE_RECORDS });
  }
}

/**
 * GET /api/videos/filters - Distinct filter dropdown values for Search page (SRS 3.2.2)
 */
function getFilterOptions(req, res) {
  try {
    const db = getDatabase();
    const genres = db.prepare('SELECT DISTINCT genre FROM videos ORDER BY genre ASC').all().map((r) => r.genre);
    const languages = db.prepare('SELECT DISTINCT language FROM videos ORDER BY language ASC').all().map((r) => r.language);
    const directors = db.prepare('SELECT DISTINCT director FROM videos ORDER BY director ASC').all().map((r) => r.director);
    const years = db.prepare('SELECT DISTINCT release_year FROM videos ORDER BY release_year DESC').all().map((r) => r.release_year);

    return res.json({ genres, languages, directors, years });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_RETRIEVE_RECORDS });
  }
}

/**
 * GET /api/videos/search (SRS 3.2.2)
 * Query params: q, genre, language, director, year
 */
function searchVideos(req, res) {
  try {
    const q = sanitizeString(req.query.q || '');
    const genre = sanitizeString(req.query.genre || '');
    const language = sanitizeString(req.query.language || '');
    const director = sanitizeString(req.query.director || '');
    const yearRaw = sanitizeString(req.query.year || '');

    // Empty input with no filter -> "Invalid Search"
    if (!q && !genre && !language && !director && !yearRaw) {
      return res.status(400).json({ error: config.MESSAGES.INVALID_SEARCH });
    }

    // Invalid characters check -> "Invalid Search"
    if (
      !isValidSearchText(q) ||
      !isValidSearchText(genre) ||
      !isValidSearchText(language) ||
      !isValidSearchText(director)
    ) {
      return res.status(400).json({ error: config.MESSAGES.INVALID_SEARCH });
    }

    // Non-numeric / invalid year check -> "Invalid Search"
    if (yearRaw && !isValidYear(yearRaw)) {
      return res.status(400).json({ error: config.MESSAGES.INVALID_SEARCH });
    }

    const conditions = [];
    const params = [];

    if (q) {
      conditions.push(`(
        LOWER(v.title) LIKE LOWER(?) OR
        LOWER(v.genre) LIKE LOWER(?) OR
        LOWER(v.language) LIKE LOWER(?) OR
        LOWER(v.director) LIKE LOWER(?) OR
        CAST(v.release_year AS TEXT) LIKE ?
      )`);
      const likeTerm = `%${q}%`;
      params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
    }

    if (genre) {
      conditions.push('LOWER(v.genre) = LOWER(?)');
      params.push(genre);
    }

    if (language) {
      conditions.push('LOWER(v.language) = LOWER(?)');
      params.push(language);
    }

    if (director) {
      conditions.push('LOWER(v.director) LIKE LOWER(?)');
      params.push(`%${director}%`);
    }

    if (yearRaw) {
      conditions.push('v.release_year = ?');
      params.push(Number(yearRaw));
    }

    const sql = `${VIDEO_SELECT_SQL} WHERE ${conditions.join(' AND ')} ORDER BY v.title ASC`;
    const db = getDatabase();
    const videos = db.prepare(sql).all(...params);

    if (videos.length === 0) {
      return res.json({ videos: [], message: config.MESSAGES.NO_VIDEO_FOUND });
    }

    return res.json({ videos });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_RETRIEVE_RECORDS });
  }
}

/**
 * GET /api/videos/:id (SRS 3.2.4)
 */
function getVideoDetails(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_NOT_FOUND });
    }

    const db = getDatabase();
    const video = db.prepare(`${VIDEO_SELECT_SQL} WHERE v.video_id = ?`).get(id);

    if (!video) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_NOT_FOUND });
    }

    return res.json({ video });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_LOAD_DETAILS });
  }
}

/**
 * GET /api/videos/:id/stream-info (SRS 3.2.5)
 * Performs server-side file existence and format validation before playback.
 */
function checkVideoStream(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_NOT_FOUND });
    }

    const db = getDatabase();
    const video = db.prepare(`${VIDEO_SELECT_SQL} WHERE v.video_id = ?`).get(id);

    if (!video) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_NOT_FOUND });
    }

    const media = resolveMediaPath(video.file_path);
    if (!media) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_FILE_NOT_FOUND });
    }

    if (media.isRemote) {
      const ext = path.extname(new URL(media.url).pathname).toLowerCase();
      if (ext && !config.SUPPORTED_VIDEO_EXTENSIONS.includes(ext)) {
        return res.status(415).json({ error: config.MESSAGES.UNSUPPORTED_VIDEO_FORMAT });
      }
      return res.json({
        playable: true,
        streamUrl: media.url,
        mimeType: MIME_BY_EXT[ext] || 'video/mp4',
        video
      });
    }

    // Server-side file existence check (SRS 3.2.5)
    if (!fs.existsSync(media.absPath)) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_FILE_NOT_FOUND });
    }

    const ext = path.extname(media.absPath).toLowerCase();
    if (!config.SUPPORTED_VIDEO_EXTENSIONS.includes(ext)) {
      return res.status(415).json({ error: config.MESSAGES.UNSUPPORTED_VIDEO_FORMAT });
    }

    return res.json({
      playable: true,
      streamUrl: `/api/videos/${video.video_id}/stream`,
      mimeType: MIME_BY_EXT[ext] || 'video/mp4',
      video
    });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.VIDEO_PLAYBACK_FAILED });
  }
}

/**
 * GET /api/videos/:id/stream (SRS 3.2.5)
 * Streams video bytes with HTTP Range support.
 */
function streamVideo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_NOT_FOUND });
    }

    const db = getDatabase();
    const video = db.prepare('SELECT video_id, file_path FROM videos WHERE video_id = ?').get(id);
    if (!video) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_NOT_FOUND });
    }

    const media = resolveMediaPath(video.file_path);
    if (!media) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_FILE_NOT_FOUND });
    }
    if (media.isRemote) {
      return res.redirect(media.url);
    }

    if (!fs.existsSync(media.absPath)) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_FILE_NOT_FOUND });
    }

    const ext = path.extname(media.absPath).toLowerCase();
    if (!config.SUPPORTED_VIDEO_EXTENSIONS.includes(ext)) {
      return res.status(415).json({ error: config.MESSAGES.UNSUPPORTED_VIDEO_FORMAT });
    }

    const stat = fs.statSync(media.absPath);
    const fileSize = stat.size;
    const contentType = MIME_BY_EXT[ext] || 'video/mp4';
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (Number.isNaN(start) || start >= fileSize || end >= fileSize || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${fileSize}`);
        return res.end();
      }

      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType
      });
      const stream = fs.createReadStream(media.absPath, { start, end });
      stream.on('error', () => {
        if (!res.headersSent) {
          res.status(500).json({ error: config.MESSAGES.VIDEO_PLAYBACK_FAILED });
        } else {
          res.end();
        }
      });
      return stream.pipe(res);
    }

    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes'
    });
    const stream = fs.createReadStream(media.absPath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).json({ error: config.MESSAGES.VIDEO_PLAYBACK_FAILED });
      } else {
        res.end();
      }
    });
    return stream.pipe(res);
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.VIDEO_PLAYBACK_FAILED });
  }
}

module.exports = {
  VIDEO_SELECT_SQL,
  getDashboardVideos,
  getFilterOptions,
  searchVideos,
  getVideoDetails,
  checkVideoStream,
  streamVideo
};
