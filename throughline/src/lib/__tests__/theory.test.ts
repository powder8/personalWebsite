import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkProgress,
  isAllowedTheoryOrigin,
  learnerMayVisit,
  MAX_PROGRESS_BYTES,
  safeTheoryReturn,
  theoryCorsHeaders,
  THEORY_HOME,
} from '../theory';

test('production allows only https://badoo.net as an origin', () => {
  assert.equal(isAllowedTheoryOrigin('https://badoo.net', true), true);
  for (const o of [
    'http://badoo.net',
    'https://www.badoo.net',
    'https://badoo.net.evil.com',
    'https://evilbadoo.net',
    'https://badoo.net:8443',
    'http://localhost:8137',
    'null',
    '',
    null,
    undefined,
  ]) {
    assert.equal(isAllowedTheoryOrigin(o, true), false, String(o));
  }
});

test('development also allows localhost on any port', () => {
  assert.equal(isAllowedTheoryOrigin('http://localhost:8137', false), true);
  assert.equal(isAllowedTheoryOrigin('http://127.0.0.1:3000', false), true);
  assert.equal(isAllowedTheoryOrigin('http://localhost.evil.com', false), false);
  assert.equal(isAllowedTheoryOrigin('http://localhost:8137/theory-test/', false), false);
});

test('return URLs must be on an allowed origin and under /theory-test/', () => {
  assert.equal(safeTheoryReturn('https://badoo.net/theory-test/#/learn/motorway', true), 'https://badoo.net/theory-test/#/learn/motorway');
  assert.equal(safeTheoryReturn('https://badoo.net/finances/', true), THEORY_HOME);
  assert.equal(safeTheoryReturn('https://evil.com/theory-test/', true), THEORY_HOME);
  assert.equal(safeTheoryReturn('//evil.com/theory-test/', true), THEORY_HOME);
  assert.equal(safeTheoryReturn('/theory-test/', true), THEORY_HOME);
  assert.equal(safeTheoryReturn('javascript:alert(1)', true), THEORY_HOME);
  assert.equal(safeTheoryReturn(undefined, true), THEORY_HOME);
  assert.equal(safeTheoryReturn('http://localhost:8137/theory-test/', true), THEORY_HOME);
  assert.equal(safeTheoryReturn('http://localhost:8137/theory-test/', false), 'http://localhost:8137/theory-test/');
});

test('CORS headers echo allowed origins only, with credentials', () => {
  const ok = theoryCorsHeaders('https://badoo.net');
  assert.equal(ok['Access-Control-Allow-Origin'], 'https://badoo.net');
  assert.equal(ok['Access-Control-Allow-Credentials'], 'true');
  const no = theoryCorsHeaders('https://evil.com');
  assert.equal(no['Access-Control-Allow-Origin'], undefined);
  assert.equal(no.Vary, 'Origin');
});

test('progress documents must have the course shape and fit the size limit', () => {
  const good = { data: { v: 1, cards: {}, log: [] } };
  assert.equal(checkProgress(good, 40).ok, true);
  assert.equal(checkProgress(good, MAX_PROGRESS_BYTES + 1).ok, false);
  assert.equal(checkProgress(null, 4).ok, false);
  assert.equal(checkProgress([], 2).ok, false);
  assert.equal(checkProgress({ data: [] }, 10).ok, false);
  assert.equal(checkProgress({ data: { cards: [], log: [] } }, 10).ok, false);
  assert.equal(checkProgress({ data: { cards: {} } }, 10).ok, false);
});

test('theory-only learners stay on the theory pages', () => {
  assert.equal(learnerMayVisit('/theory'), true);
  assert.equal(learnerMayVisit('/theory/signin'), true);
  assert.equal(learnerMayVisit('/api/theory/progress'), true);
  assert.equal(learnerMayVisit('/me'), false);
  assert.equal(learnerMayVisit('/coach'), false);
  assert.equal(learnerMayVisit('/theoryx'), false);
  assert.equal(learnerMayVisit('/api/athletes/abc/zones'), false);
});
