const express = require('express');
const categoryController = require('../controllers/categoryController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Browse categories & videos by category (all logged-in roles)
router.get('/', requireAuth, categoryController.listCategories);
router.get('/:identifier/videos', requireAuth, categoryController.getVideosByCategory);

// Category management (Administrator only - SRS 3.2.6 / 3.3.4)
router.post('/', requireAuth, requireAdmin, categoryController.createCategory);
router.put('/:id', requireAuth, requireAdmin, categoryController.updateCategory);
router.delete('/:id', requireAuth, requireAdmin, categoryController.deleteCategory);

module.exports = router;
