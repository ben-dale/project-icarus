# Project Icarus

An online version of The Resistance: Avalon for 5 to 10 players. Everyone plays in their own browser, usually on a phone.

- `client/`: Vue 3, built with Vite
- `server/`: Express and socket.io, with rooms stored in SQLite

## Development

Needs Node 22.13 or newer.

```shell
cd server && npm install && npm run serve   # port 3000
cd client && npm install && npm run serve   # port 8080, open this one
```

The client forwards its websocket to port 3000. To try a game alone, open the lobby link in five separate private windows or browsers. Tabs of the same browser share one seat.

Every screen can be viewed on its own at `http://localhost:8080/components`.

## Tests

```shell
cd server && npm test                # rules, and full games over real sockets
cd client && npm test && npm run lint
```

## How it works

- Every player has a public id and a secret token. The token stays in their browser and gets them their seat back after a lost connection.
- In a lobby a disconnected player keeps their seat for 30 seconds. A running game pauses until they return. The others see a code that lets the player return from a different browser.
- `server/avalon/Broadcast.js` is the only place that sends game state. It decides what each person may see, so keep it that way.
- Rooms are deleted after 12 hours without activity.

**Run only one server.** All players of a room must be connected to the same process, and the database is a local file.

## Deployment

Hosted on [Fly.io](https://fly.io) with one machine and one volume. The Docker build compiles the client.

```shell
fly deploy --ha=false
```

Running games survive a deploy: browsers reconnect on their own.
