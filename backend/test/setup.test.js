import assert from 'node:assert/strict';
import { test } from 'node:test';
import { api, guest } from './support/api.js';

const newPassword = { password: 'another-long-password', again: 'another-long-password' };

test('the first admin sets up Vmitr with the setup code, once', async () => {
  const form = { name: 'First Admin', email: 'first@example.com', ...newPassword };
  assert.equal((await guest.get('/auth/setup')).status, 200);
  assert.equal((await guest.post('/auth/setup', { ...form, code: 'a wrong code here' })).status, 422);
  const made = await guest.post('/auth/setup', { ...form, code: 'setup-code-for-tests' });
  assert.equal(made.status, 201);
  assert.equal((await api(made.body.access_token).get('/me')).body.is_admin, true);
  assert.equal((await guest.get('/auth/setup')).status, 404);
  assert.match((await guest.post('/auth/setup', { ...form, code: 'setup-code-for-tests' })).body.error, /already set up/);
});
