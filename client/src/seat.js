// Remembers which seat this browser has in a room. The token is what proves it
// to the server, so it is never shown or shared.
const key = (roomId) => `icarus.seat.${roomId}`

export function loadSeat(roomId) {
  try {
    return JSON.parse(localStorage.getItem(key(roomId))) || {}
  } catch {
    return {}
  }
}

export function saveSeat(roomId, seat) {
  try {
    localStorage.setItem(key(roomId), JSON.stringify(seat))
  } catch {
    // Storage is blocked: the game works, but a reload loses the seat.
  }
}
