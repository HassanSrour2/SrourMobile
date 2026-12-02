const bcrypt = require('bcryptjs');

// bcrypt "cost": the hash is computed 2^10 times. Higher is slower for an
// attacker guessing passwords, but also slower for every login. 10 is the usual choice.
const SALT_ROUNDS = 10;

// The plain password is hashed once and then forgotten; only the hash is stored.
// bcrypt picks a random salt and bakes it into the hash, so two customers with
// the same password get different hashes.
function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

// Hashes the submitted password with the salt stored in the hash and compares.
// It never "decrypts" anything.
function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

// express-session's regenerate() and destroy() take callbacks. Wrapping them
// in a Promise lets the controllers `await` them like everything else.
function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((err) => (err ? reject(err) : resolve()));
  });
}

module.exports = { hashPassword, verifyPassword, regenerateSession, destroySession };
