const crypto = require('node:crypto');

// Players read these out and type them in. Without vowels there are no
// accidental words, and nothing that looks like a digit.
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';

module.exports = {
  newRoomId: () => Array.from({ length: 6 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join(''),
  newPlayerId: () => crypto.randomUUID(),
  // Proves that a browser owns a seat. Never sent to anyone else.
  newToken: () => crypto.randomBytes(24).toString('base64url')
};
