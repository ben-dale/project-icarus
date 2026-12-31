# Project Icarus

An online version of The Resistance: Avalon for 5 to 10 players. Everyone plays in their own browser, usually on a phone.

- `client/`: Vue 3, built with Vite
- `server/`: Express and socket.io, with rooms stored in SQLite

## Development

Needs Node 22.13 or newer.

```shell
make dev   # installs what is needed, then open http://localhost:8080
```

Run `make` to list all commands. The client runs on port 8080 and forwards its websocket to the server on port 3000. To try a game alone, open the lobby link in five separate private windows or browsers. Tabs of the same browser share one seat.

Every screen can be viewed on its own at `http://localhost:8080/components`.

## Tests

```shell
make test    # game rules, full games over real sockets, and every screen
make check   # the same plus lint and the client build
```

## How it works

- Every player has a public id and a secret token. The token stays in their browser and gets them their seat back after a lost connection.
- In a lobby a disconnected player keeps their seat for two minutes. A running game goes on and waits only when that player has to act. To return from a different browser, more than half of the connected players, and at least three, have to allow it. The owner can always return everyone to the lobby; the others only while the owner is missing.
- `server/avalon/Broadcast.js` is the only place that sends game state. It decides what each person may see, so keep it that way.
- The Resistance is Avalon without special roles, so both use the rules in `server/avalon`. A room stores its game as `type`; `client/src/games.js` has the words each game uses on the screen.
- Rooms are deleted after 12 hours without activity.

**Run only one server.** All players of a room must be connected to the same process, and the database is a local file.

## Deployment

Hosted on [Fly.io](https://fly.io) with one machine and one volume. The Docker build compiles the client.

```shell
make deploy
```

Running games survive a deploy: browsers reconnect on their own.
