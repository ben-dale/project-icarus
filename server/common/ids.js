const crypto = require('node:crypto');

// Without characters that are easily confused, as people read codes aloud.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

module.exports = {
  newRoomId: () => crypto.randomBytes(4).toString('hex'),
  newPlayerId: () => crypto.randomUUID(),
  // Proves that a browser owns a seat. Never sent to anyone else.
  newToken: () => crypto.randomBytes(24).toString('base64url'),
  newRejoinCode: () => Array.from({ length: 8 }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join('')
};
