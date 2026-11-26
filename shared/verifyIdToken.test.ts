import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateKeyPair, SignJWT } from 'jose';
import { verifyIdToken } from './verifyIdToken.ts';

const project = 'demo-project';
const now = Math.floor(Date.now() / 1000);
const good = await generateKeyPair('RS256');
const other = await generateKeyPair('RS256');

function sign(claims: Record<string, unknown> = {}, key = good.privateKey) {
  return new SignJWT({
    sub: 'user-1',
    email: 'dj@example.com',
    aud: project,
    iss: `https://securetoken.google.com/${project}`,
    iat: now - 10,
    auth_time: now - 10,
    exp: now + 600,
    ...claims,
  })
    .setProtectedHeader({ alg: 'RS256' })
    .sign(key);
}

const check = (token: string) => verifyIdToken(token, project, async () => good.publicKey);

test('accepts a valid token', async () => {
  assert.deepEqual(await check(await sign()), { uid: 'user-1', email: 'dj@example.com' });
});

test('rejects bad tokens', async () => {
  const bad = [
    sign({}, other.privateKey),
    sign({ aud: 'other-project' }),
    sign({ iss: 'https://securetoken.google.com/other-project' }),
    sign({ exp: now - 1 }),
    sign({ exp: undefined }),
    sign({ sub: '' }),
    sign({ iat: now + 600 }),
    sign({ auth_time: now + 600 }),
    sign({ auth_time: undefined }),
  ];
  for (const token of bad) await assert.rejects(check(await token));
  await assert.rejects(check('junk'));
});
