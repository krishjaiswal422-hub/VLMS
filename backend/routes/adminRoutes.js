const express = require('express');
const adminController = require('../controllers/adminController');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { handleMediaUpload } = require('../middleware/upload');

const router = express.Router();

// Enforce Administrator role on all video management APIs (returns 403 otherwise)
router.use(requireAuth, requireAdmin);

router.get('/videos', adminController.getAllVideos);
router.post('/videos', handleMediaUpload, adminController.createVideo);
router.put('/videos/:id', handleMediaUpload, adminController.updateVideo);
router.delete('/videos/:id', adminController.deleteVideo);

module.exports = router;
