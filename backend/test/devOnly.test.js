'use strict';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert');

const { devOnly } = require('../src/middleware/devOnly');

function createMockRes() {
    return {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        }
    };
}

describe('devOnly middleware', () => {
    const originalNodeEnv = process.env.NODE_ENV;

    afterEach(() => {
        if (originalNodeEnv === undefined) {
            delete process.env.NODE_ENV;
        } else {
            process.env.NODE_ENV = originalNodeEnv;
        }
    });

    it('returns 404 in production without calling next', () => {
        process.env.NODE_ENV = 'production';

        const req = { headers: {} };
        const res = createMockRes();
        let nextCalled = false;

        devOnly(req, res, () => {
            nextCalled = true;
        });

        assert.strictEqual(nextCalled, false);
        assert.strictEqual(res.statusCode, 404);
        assert.deepStrictEqual(res.body, {
            error: 'Not found',
            message: 'The requested resource does not exist'
        });
    });

    it('returns 401 in non-production when no token is provided', async () => {
        process.env.NODE_ENV = 'development';

        const req = { headers: {} };
        const res = createMockRes();
        let nextCalled = false;

        await new Promise((resolve) => {
            devOnly(req, res, () => {
                nextCalled = true;
                resolve();
            });
            setImmediate(resolve);
        });

        assert.strictEqual(nextCalled, false);
        assert.strictEqual(res.statusCode, 401);
        assert.strictEqual(res.body.error, 'Access token required');
    });
});