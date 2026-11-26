import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

// Firebase ID token checks, per Firebase's "verify ID tokens using a third-party JWT library".
const googleKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export async function verifyIdToken(
  token: string,
  projectId: string,
  keys: JWTVerifyGetKey = googleKeys
): Promise<{ uid: string; email: string }> {
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ['RS256'],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
    requiredClaims: ['exp', 'iat', 'sub', 'auth_time'],
  });
  const now = Math.floor(Date.now() / 1000);
  if (!payload.sub || Number(payload.iat) > now || !(Number(payload.auth_time) <= now)) {
    throw new Error('Invalid Firebase ID token claims');
  }
  return { uid: payload.sub, email: typeof payload.email === 'string' ? payload.email : '' };
}
