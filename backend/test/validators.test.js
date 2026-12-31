const test = require('node:test');
const assert = require('node:assert/strict');
const { usernameError, passwordError, monthStart } = require('../validators');

test('username validation accepts unique-name-safe characters', () => {
  assert.equal(usernameError('center.admin_1'), null);
});

test('username validation rejects short and whitespace-containing names', () => {
  assert.notEqual(usernameError('ab'), null);
  assert.notEqual(usernameError('center admin'), null);
});

test('password validation enforces minimum length and bcrypt byte limit', () => {
  assert.equal(passwordError('12345678'), null);
  assert.notEqual(passwordError('1234567'), null);
  assert.equal(passwordError('correct-horse'), null);
  assert.notEqual(passwordError('😀'.repeat(19)), null);
});

test('monthly plan month validation accepts a real month and rejects invalid values', () => {
  assert.equal(monthStart('2026-03'), '2026-03-01');
  assert.equal(monthStart('2026-13'), null);
  assert.equal(monthStart('0999-12'), null);
  assert.equal(monthStart('2026-03-01'), null);
});
