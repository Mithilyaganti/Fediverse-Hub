const { authenticateToken } = require('./auth');

/**
 * Restrict routes to non-production environments with authenticated access.
 * Returns 404 in production; delegates to authenticateToken otherwise.
 */
function devOnly(req, res, next) {
    if (process.env.NODE_ENV === 'production') {
        return res.status(404).json({
            error: 'Not found',
            message: 'The requested resource does not exist'
        });
    }

    return authenticateToken(req, res, next);
}

module.exports = { devOnly };