const express = require('express');
const videoController = require('../controllers/videoController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// All video viewing/searching/playback routes require an authenticated user (Admin, Librarian, or Member)
router.use(requireAuth);

router.get('/dashboard', videoController.getDashboardVideos);
router.get('/filters', videoController.getFilterOptions);
router.get('/search', videoController.searchVideos);
router.get('/:id/stream-info', videoController.checkVideoStream);
router.get('/:id/stream', videoController.streamVideo);
router.get('/:id', videoController.getVideoDetails);

module.exports = router;
