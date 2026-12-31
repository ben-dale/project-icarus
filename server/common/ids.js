const crypto = require('node:crypto');

module.exports = {
  newRoomId: () => crypto.randomBytes(4).toString('hex'),
  newPlayerId: () => crypto.randomUUID(),
  // Proves that a browser owns a seat. Never sent to anyone else.
  newToken: () => crypto.randomBytes(24).toString('base64url')
};
