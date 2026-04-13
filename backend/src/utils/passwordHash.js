import crypto from 'node:crypto';

function buildPasswordHash(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${buildPasswordHash(password, salt)}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, hash] = storedHash.split(':');
  if (!salt || !hash) {
    return false;
  }

  const inputBuffer = Buffer.from(buildPasswordHash(password, salt), 'hex');
  const storedBuffer = Buffer.from(hash, 'hex');

  if (inputBuffer.length !== storedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(inputBuffer, storedBuffer);
}