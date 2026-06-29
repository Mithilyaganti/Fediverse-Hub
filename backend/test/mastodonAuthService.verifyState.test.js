'use strict';

const fs = require('fs');
const path = require('path');
const { describe, it } = require('node:test');
const assert = require('node:assert');

const serviceSource = fs.readFileSync(
  path.resolve(__dirname, '../src/services/mastodonAuthService.js'),
  'utf8'
);

function extractMethodSource(methodName) {
  const pattern = new RegExp(`async ${methodName}\\([^)]*\\)\\s*\\{`);
  const match = pattern.exec(serviceSource);
  assert.ok(match, `Expected ${methodName} method in mastodonAuthService`);

  let depth = 0;
  let started = false;

  for (let index = match.index; index < serviceSource.length; index++) {
    const char = serviceSource[index];
    if (char === '{') {
      depth += 1;
      started = true;
    } else if (char === '}') {
      depth -= 1;
      if (started && depth === 0) {
        return serviceSource.slice(match.index, index + 1);
      }
    }
  }

  throw new Error(`Could not parse ${methodName} method body`);
}

describe('mastodonAuthService OAuth state handling', () => {
  it('defines verifyState only once', () => {
    const matches = serviceSource.match(/async verifyState\(/g) || [];
    assert.strictEqual(matches.length, 1);
  });

  it('returns structured validation results from verifyState', () => {
    const verifyStateSource = extractMethodSource('verifyState');

    assert.match(verifyStateSource, /valid:\s*false/);
    assert.match(verifyStateSource, /valid:\s*true/);
    assert.doesNotMatch(verifyStateSource, /DELETE FROM oauth_states/);
  });

  it('deletes oauth state only after handleCallback succeeds', () => {
    const handleCallbackSource = extractMethodSource('handleCallback');

    assert.match(handleCallbackSource, /DELETE FROM oauth_states WHERE state = \$1/);
  });
});
