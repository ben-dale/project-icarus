import { io } from 'socket.io-client'

// The one connection of this tab. Pages open it when they need it and close it
// when they are left, so an idle home page does not keep the server awake.
export const socket = io({ autoConnect: false, transports: ['websocket'] })
