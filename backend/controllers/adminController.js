const fs = require('fs');
const config = require('../config');
const { getDatabase } = require('../db/database');
const { validateVideoPayload } = require('../utils/validators');
const { VIDEO_SELECT_SQL } = require('./videoController');

/**
 * Removes newly uploaded files if request validation or DB insert fails.
 */
function cleanupUploadedFiles(files) {
  if (!files) return;
  for (const field of ['videoFile', 'thumbnailFile']) {
    const arr = files[field];
    if (Array.isArray(arr)) {
      for (const file of arr) {
        if (file && file.path && fs.existsSync(file.path)) {
          try {
            fs.unlinkSync(file.path);
          } catch (e) {
            // Ignore cleanup failure
          }
        }
      }
    }
  }
}

/**
 * Merges uploaded file paths into the video body payload.
 */
function mergeUploadedMedia(req) {
  const payload = { ...(req.body || {}) };
  if (req.files && req.files.videoFile && req.files.videoFile[0]) {
    payload.file_path = `/uploads/videos/${req.files.videoFile[0].filename}`;
  }
  if (req.files && req.files.thumbnailFile && req.files.thumbnailFile[0]) {
    payload.thumbnail = `/uploads/thumbnails/${req.files.thumbnailFile[0].filename}`;
  }
  return payload;
}

/**
 * GET /api/admin/videos (SRS 3.2.6)
 * Returns complete list of stored videos.
 */
function getAllVideos(req, res) {
  try {
    const db = getDatabase();
    const videos = db.prepare(`${VIDEO_SELECT_SQL} ORDER BY v.video_id DESC`).all();

    if (videos.length === 0) {
      return res.json({ videos: [], message: config.MESSAGES.NO_VIDEOS_AVAILABLE });
    }

    return res.json({ videos });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_RETRIEVE_RECORDS });
  }
}

/**
 * POST /api/admin/videos (SRS 3.2.6)
 */
function createVideo(req, res) {
  try {
    const payload = mergeUploadedMedia(req);
    const validation = validateVideoPayload(payload);
    if (!validation.valid) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        error: validation.errors.join(' '),
        errors: validation.errors
      });
    }

    const data = validation.data;
    const db = getDatabase();

    // Ensure category exists
    const category = db
      .prepare('SELECT category_id FROM categories WHERE category_id = ?')
      .get(data.category_id);
    if (!category) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ error: 'Selected category does not exist.' });
    }

    // Prevent duplicate title + release_year
    const duplicate = db
      .prepare('SELECT video_id FROM videos WHERE LOWER(title) = LOWER(?) AND release_year = ?')
      .get(data.title, data.release_year);
    if (duplicate) {
      cleanupUploadedFiles(req.files);
      return res.status(409).json({
        error: `A video titled "${data.title}" (${data.release_year}) already exists.`
      });
    }

    const info = db
      .prepare(`
        INSERT INTO videos (
          title, description, category_id, genre, language,
          director, release_year, duration, thumbnail, file_path, status
        ) VALUES (
          @title, @description, @category_id, @genre, @language,
          @director, @release_year, @duration, @thumbnail, @file_path, @status
        )
      `)
      .run(data);

    const created = db
      .prepare(`${VIDEO_SELECT_SQL} WHERE v.video_id = ?`)
      .get(info.lastInsertRowid);

    return res.status(201).json({
      message: 'Video record added successfully.',
      video: created
    });
  } catch (err) {
    cleanupUploadedFiles(req.files);
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_RETRIEVE_RECORDS });
  }
}

/**
 * PUT /api/admin/videos/:id (SRS 3.2.6)
 */
function updateVideo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      cleanupUploadedFiles(req.files);
      return res.status(404).json({ error: config.MESSAGES.VIDEO_NOT_FOUND });
    }

    const db = getDatabase();
    const existing = db.prepare('SELECT video_id FROM videos WHERE video_id = ?').get(id);
    if (!existing) {
      cleanupUploadedFiles(req.files);
      return res.status(404).json({ error: config.MESSAGES.VIDEO_NOT_FOUND });
    }

    const payload = mergeUploadedMedia(req);
    const validation = validateVideoPayload(payload);
    if (!validation.valid) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        error: validation.errors.join(' '),
        errors: validation.errors
      });
    }

    const data = validation.data;

    // Ensure category exists
    const category = db
      .prepare('SELECT category_id FROM categories WHERE category_id = ?')
      .get(data.category_id);
    if (!category) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ error: 'Selected category does not exist.' });
    }

    // Prevent duplicate title + release_year on another video record
    const duplicate = db
      .prepare('SELECT video_id FROM videos WHERE LOWER(title) = LOWER(?) AND release_year = ? AND video_id != ?')
      .get(data.title, data.release_year, id);
    if (duplicate) {
      cleanupUploadedFiles(req.files);
      return res.status(409).json({
        error: `Another video titled "${data.title}" (${data.release_year}) already exists.`
      });
    }

    db.prepare(`
      UPDATE videos SET
        title = @title,
        description = @description,
        category_id = @category_id,
        genre = @genre,
        language = @language,
        director = @director,
        release_year = @release_year,
        duration = @duration,
        thumbnail = @thumbnail,
        file_path = @file_path,
        status = @status
      WHERE video_id = @video_id
    `).run({ ...data, video_id: id });

    const updated = db.prepare(`${VIDEO_SELECT_SQL} WHERE v.video_id = ?`).get(id);

    return res.json({
      message: 'Video record updated successfully.',
      video: updated
    });
  } catch (err) {
    cleanupUploadedFiles(req.files);
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_RETRIEVE_RECORDS });
  }
}

/**
 * DELETE /api/admin/videos/:id (SRS 3.2.6)
 */
function deleteVideo(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_NOT_FOUND });
    }

    const db = getDatabase();
    const existing = db.prepare('SELECT video_id FROM videos WHERE video_id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: config.MESSAGES.VIDEO_NOT_FOUND });
    }

    db.prepare('DELETE FROM videos WHERE video_id = ?').run(id);
    return res.json({ message: 'Video record deleted successfully.' });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_RETRIEVE_RECORDS });
  }
}

module.exports = {
  getAllVideos,
  createVideo,
  updateVideo,
  deleteVideo
};
