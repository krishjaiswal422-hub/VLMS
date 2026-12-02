const config = require('../config');
const { getDatabase } = require('../db/database');
const { validateCategoryName } = require('../utils/validators');
const { VIDEO_SELECT_SQL } = require('./videoController');

/**
 * GET /api/categories (SRS 3.2.3)
 * Lists all categories with their video counts.
 */
function listCategories(req, res) {
  try {
    const db = getDatabase();
    const categories = db
      .prepare(`
        SELECT c.category_id, c.name, COUNT(v.video_id) AS video_count
        FROM categories c
        LEFT JOIN videos v ON c.category_id = v.category_id
        GROUP BY c.category_id, c.name
        ORDER BY c.name ASC
      `)
      .all();

    return res.json({ categories });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_LOAD_CATEGORY });
  }
}

/**
 * GET /api/categories/:identifier/videos (SRS 3.2.3)
 * :identifier can be a numeric category_id or a category name.
 */
function getVideosByCategory(req, res) {
  try {
    const raw = (req.params.identifier || '').trim();
    if (!raw) {
      return res.status(404).json({ error: config.MESSAGES.CATEGORY_NOT_FOUND });
    }

    const db = getDatabase();
    let category = null;

    if (/^\d+$/.test(raw)) {
      category = db
        .prepare('SELECT category_id, name FROM categories WHERE category_id = ?')
        .get(Number(raw));
    } else {
      category = db
        .prepare('SELECT category_id, name FROM categories WHERE LOWER(name) = LOWER(?)')
        .get(raw);
    }

    if (!category) {
      return res.status(404).json({ error: config.MESSAGES.CATEGORY_NOT_FOUND });
    }

    const videos = db
      .prepare(`${VIDEO_SELECT_SQL} WHERE v.category_id = ? ORDER BY v.title ASC`)
      .all(category.category_id);

    if (videos.length === 0) {
      return res.json({
        category,
        videos: [],
        message: config.MESSAGES.NO_VIDEOS_IN_CATEGORY
      });
    }

    return res.json({ category, videos });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_LOAD_CATEGORY });
  }
}

/**
 * POST /api/categories (Admin only - SRS 3.2.6 / 3.3.4)
 */
function createCategory(req, res) {
  try {
    const validation = validateCategoryName(req.body.name);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const db = getDatabase();
    const existing = db
      .prepare('SELECT category_id FROM categories WHERE LOWER(name) = LOWER(?)')
      .get(validation.name);

    if (existing) {
      return res.status(409).json({ error: 'Category already exists.' });
    }

    const info = db.prepare('INSERT INTO categories (name) VALUES (?)').run(validation.name);
    const created = db
      .prepare('SELECT category_id, name FROM categories WHERE category_id = ?')
      .get(info.lastInsertRowid);

    return res.status(201).json({
      message: 'Category added successfully.',
      category: created
    });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_LOAD_CATEGORY });
  }
}

/**
 * PUT /api/categories/:id (Admin only - SRS 3.2.6 / 3.3.4)
 */
function updateCategory(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({ error: config.MESSAGES.CATEGORY_NOT_FOUND });
    }

    const validation = validateCategoryName(req.body.name);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const db = getDatabase();
    const current = db.prepare('SELECT category_id, name FROM categories WHERE category_id = ?').get(id);
    if (!current) {
      return res.status(404).json({ error: config.MESSAGES.CATEGORY_NOT_FOUND });
    }

    const duplicate = db
      .prepare('SELECT category_id FROM categories WHERE LOWER(name) = LOWER(?) AND category_id != ?')
      .get(validation.name, id);
    if (duplicate) {
      return res.status(409).json({ error: 'Another category with this name already exists.' });
    }

    db.prepare('UPDATE categories SET name = ? WHERE category_id = ?').run(validation.name, id);
    const updated = db.prepare('SELECT category_id, name FROM categories WHERE category_id = ?').get(id);

    return res.json({
      message: 'Category updated successfully.',
      category: updated
    });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_LOAD_CATEGORY });
  }
}

/**
 * DELETE /api/categories/:id (Admin only - SRS 3.2.6 / 3.3.4)
 * Automatically deletes all videos belonging to the category inside a transaction.
 */
function deleteCategory(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({ error: config.MESSAGES.CATEGORY_NOT_FOUND });
    }

    const db = getDatabase();
    const current = db.prepare('SELECT category_id, name FROM categories WHERE category_id = ?').get(id);
    if (!current) {
      return res.status(404).json({ error: config.MESSAGES.CATEGORY_NOT_FOUND });
    }

    const deleteTx = db.transaction((categoryId) => {
      const videoResult = db.prepare('DELETE FROM videos WHERE category_id = ?').run(categoryId);
      db.prepare('DELETE FROM categories WHERE category_id = ?').run(categoryId);
      return videoResult.changes;
    });

    const deletedVideos = deleteTx(id);
    const msg =
      deletedVideos > 0
        ? `Category "${current.name}" and ${deletedVideos} video(s) deleted successfully.`
        : `Category "${current.name}" deleted successfully.`;

    return res.json({ message: msg, deletedVideos });
  } catch (err) {
    return res.status(500).json({ error: config.MESSAGES.UNABLE_TO_LOAD_CATEGORY });
  }
}

module.exports = {
  listCategories,
  getVideosByCategory,
  createCategory,
  updateCategory,
  deleteCategory
};
