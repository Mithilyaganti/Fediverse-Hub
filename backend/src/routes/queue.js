const express = require('express');
const queueController = require('../controllers/queueController');
const { authenticateToken } = require('../middleware/auth');
const { devOnly } = require('../middleware/devOnly');

const router = express.Router();

// Queue statistics (authenticated; available in all environments)
router.get('/stats', authenticateToken, queueController.getQueueStats);

// Development-only endpoints (auth required; return 404 when NODE_ENV=production)
router.post('/test-simple', devOnly, queueController.testSimpleJob);
router.post('/test-content-fetch', devOnly, queueController.testContentAggregation);
router.post('/seed-test-data', devOnly, queueController.seedTestData);
router.get('/cached-posts', devOnly, queueController.getCachedPosts);
router.post('/test/content-aggregation', devOnly, queueController.addContentAggregationJob);
router.post('/test/notification', devOnly, queueController.addNotificationJob);
router.post('/test/user-action', devOnly, queueController.addUserActionJob);
router.post('/test/bulk-jobs', devOnly, queueController.createBulkJobs);
router.post('/cleanup', devOnly, queueController.cleanupQueues);

module.exports = router;
