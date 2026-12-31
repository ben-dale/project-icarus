<template>
  <!-- Also catches every tap: nothing can be sent now. -->
  <div v-if="!online" class="fixed inset-0 z-20 flex flex-col justify-end bg-night/60">
    <p class="bg-ivory px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-center font-semibold text-night" role="alert">Connection lost. Reconnecting…</p>
  </div>

  <template v-if="isSeated">
    <Lobby
      v-if="room.game.screen == 'LOBBY'"
      :playerId="playerId"
      :room="room"
      :players="shownPlayers"
      :isPlayerReady="isPlayerReady"
      :minPlayers="5"
      @percival-enabled="percivalEnabled"
      @oberon-enabled="oberonEnabled"
      @morgana-enabled="morganaEnabled"
      @quest-log-enabled="questLogEnabled"
      @player-removed="removePlayer"
      @game-changed="changeGame"
      @player-ready="readyUp"
      @player-not-ready="notReady"
    />
    <RoleReveal
      v-if="room.game.screen == 'ROLE_REVEAL'"
      :roomId="room.id"
      :isOwner="playerId == room.ownerId"
      :players="shownPlayers"
      :isPlayerReady="isPlayerReady"
      :team="team"
      :role="role"
      :settings="room.game.settings"
      :metadata="metadata"
      @player-ready="readyUp"
      @player-not-ready="notReady"
      @end-game="endGame"
    >
      <AbsentPlayers
        v-if="absentPlayers.length > 0"
        :roomId="room.id"
        :ownerName="ownerName"
        :canEnd="canEnd"
        :players="absentPlayers"
        :playerId="playerId"
        :requests="room.seatRequests"
        @answer="answerSeatRequest"
        @end-game="endGame"
      />
    </RoleReveal>
    <Game
      v-if="room.game.screen == 'GAME'"
      :roomId="room.id"
      :game="room.game"
      :players="shownPlayers"
      :team="team"
      :role="role"
      :vote="vote"
      :metadata="metadata"
      :playerId="playerId"
      :isOwner="playerId == room.ownerId"
      :isPlayerReady="isPlayerReady"
      @reveal-quest-vote="revealQuestVote"
      @propose-player-for-quest="proposePlayerForQuest"
      @unpropose-player-for-quest="unproposePlayerForQuest"
      @select-merlin-for-id="selectMerlinForId"
      @unselect-merlin-for-id="unselectMerlinForId"
      @player-ready="readyUp"
      @end-game="endGame"
      @player-approve-proposal="playerApproveVote"
      @player-succeed-quest="playerSucceedQuest"
    >
      <AbsentPlayers
        v-if="absentPlayers.length > 0"
        :roomId="room.id"
        :ownerName="ownerName"
        :canEnd="canEnd"
        :players="absentPlayers"
        :playerId="playerId"
        :requests="room.seatRequests"
        @answer="answerSeatRequest"
        @end-game="endGame"
      />
    </Game>
  </template>

  <GameScreen v-else plain>
    <RoomClosed v-if="roomMissing" message="This game does not exist or has expired." />
    <template v-else-if="room">
      <SeatChooser
        v-if="room.game.closed && room.disconnectedPlayerIds.length > 0"
        :players="room.absentPlayers || []"
        :pendingId="pendingSeatId"
        :refusal="seatRefusal"
        @choose="requestSeat"
      />
      <RoomClosed v-else-if="room.game.closed" />
      <RoomClosed v-else-if="joinError == 'full'" message="This game is full." />
      <template v-else>
        <p v-if="removed" class="text-center" role="alert">You were removed from the lobby.</p>
        <StepHeading title="Enter your name" />
        <TextInput buttonText="Join" placeholder="Name" :length="8" @submit="joinSession" />
        <p v-if="joinError == 'name'" class="text-center" role="alert">Someone in this game already has that name. Please choose another.</p>
      </template>
    </template>
  </GameScreen>
</template>

<script>
import { computed } from "vue";
import AbsentPlayers from "@/components/common/AbsentPlayers.vue";
import SeatChooser from "@/components/common/SeatChooser.vue";
import RoomClosed from "@/components/common/RoomClosed.vue";
import TextInput from "@/components/common/TextInput.vue";
import Lobby from "@/components/common/Lobby.vue";
import RoleReveal from "@/components/avalon/RoleReveal.vue";
import Game from "@/components/avalon/Game.vue";
import GameScreen from "@/components/ui/GameScreen.vue";
import StepHeading from "@/components/ui/StepHeading.vue";
import { keepScreenOn, vibrate } from "@/phone";
import { socket } from "@/socket";
import { loadSeat, saveSeat } from "@/seat";
import { gameOf } from "@/games";

export default {
  name: "GameRoom",
  components: { AbsentPlayers, SeatChooser, TextInput, Lobby, RoleReveal, Game, GameScreen, RoomClosed, StepHeading },
  props: {
    roomId: String
  },
  provide() {
    return { words: computed(() => gameOf(this.room?.game.type)) };
  },
  data() {
    return {
      room: null,
      online: true, // false once a connection is lost
      removed: false, // by the owner of the lobby
      roomMissing: false,
      joinError: null, // 'full' or 'name'
      pendingSeatId: null, // the seat this browser is asking for
      seatRefusal: null,
      playerId: null, // set while this browser has a seat
      players: [],
      team: null,
      role: null,
      vote: null,
      metadata: []
    };
  },
  computed: {
    // The seat, the players and the room arrive one after the other. Nothing of
    // the game is shown until all three fit together.
    isSeated() {
      return Boolean(
        this.playerId &&
          this.room &&
          this.room.playerIds.includes(this.playerId) &&
          this.getPlayerById(this.playerId)
      );
    },
    shownPlayers() {
      return this.players.map(p => ({ ...p, absent: this.room.disconnectedPlayerIds.includes(p.id) }));
    },
    absentPlayers() {
      return this.shownPlayers.filter(p => p.absent);
    },
    ownerName() {
      return this.getPlayerById(this.room.ownerId)?.name;
    },
    canEnd() {
      return this.playerId == this.room.ownerId || this.room.disconnectedPlayerIds.includes(this.room.ownerId);
    },
    isPlaying() {
      return this.isSeated && this.room.game.closed;
    },
    // Null until it is known, so that opening the page does not count as a change.
    isMyTurn() {
      if (!this.isPlaying) {
        return null;
      }
      return this.room.game.screen == "GAME" && this.room.game.waitingFor.includes(this.playerId);
    },
    isPlayerReady() {
      const player = this.getPlayerById(this.playerId);
      return Boolean(player && player.ready);
    }
  },
  watch: {
    isMyTurn(now, before) {
      if (now && before === false) {
        vibrate();
      }
    },
    isPlaying(playing) {
      this.letScreenOff?.();
      this.letScreenOff = playing ? keepScreenOn() : null;
    }
  },
  created() {
    this.name = loadSeat(this.roomId).name;
    this.listeners = {
      connect: () => {
        this.online = true;
        this.enterRoom();
      },
      disconnect: reason => {
        this.online = false;
        if (reason == "io server disconnect") {
          socket.connect(); // the only case that is not retried by itself
        }
      },
      seated: this.seated,
      unseated: this.unseated,
      removed: () => {
        this.playerId = null;
        this.name = undefined;
        this.removed = true;
        saveSeat(this.roomId, {});
      },
      "room-missing": () => (this.roomMissing = true),
      "join-failed": ({ reason }) => (this.joinError = reason),
      "seat-pending": ({ playerId }) => {
        this.pendingSeatId = playerId;
        this.seatRefusal = null;
      },
      "seat-refused": ({ reason }) => {
        this.pendingSeatId = null;
        this.seatRefusal = reason;
        this.enterRoom(); // who is missing may have changed
      },
      "players-updated": players => (this.players = players),
      "player-assigned": player => {
        this.team = player.team;
        this.role = player.role;
        this.vote = player.vote;
        this.metadata = player.metadata;
      },
      "room-updated": room => (this.room = room)
    };
    Object.entries(this.listeners).forEach(([event, fn]) => socket.on(event, fn));
    if (socket.connected) {
      this.enterRoom(); // came here from the home page
    } else {
      socket.connect();
    }
  },
  beforeUnmount() {
    this.letScreenOff?.();
    Object.entries(this.listeners).forEach(([event, fn]) => socket.off(event, fn));
    socket.disconnect();
  },
  methods: {
    // Runs on every connect, so a lost connection gets its seat back by itself.
    enterRoom() {
      this.pendingSeatId = null; // does not outlive a connection
      socket.emit("get-room", {
        roomId: this.roomId,
        token: loadSeat(this.roomId).token
      });
    },
    seated({ playerId, token }) {
      if (this.pendingSeatId) {
        this.name = this.room.absentPlayers.find(p => p.id == playerId)?.name;
      }
      this.playerId = playerId;
      this.pendingSeatId = null;
      this.joinError = null;
      this.removed = false;
      saveSeat(this.roomId, { token, name: this.name });
    },
    // The seat was given up after being away for too long. While the lobby is
    // open, simply take a new one under the same name.
    unseated() {
      this.playerId = null;
      saveSeat(this.roomId, { name: this.name });
      if (this.name) {
        this.joinSession(this.name);
      }
    },
    getPlayerById(playerId) {
      return this.players.find(p => p.id == playerId);
    },
    // Dropped while offline: the seat is gone until the server has seen the token
    // again, so it would not count.
    send(event, data) {
      if (this.online) {
        socket.emit(...(data === undefined ? [event] : [event, data]));
      }
    },
    removePlayer(playerId) {
      this.send("player-removed", { playerId });
    },
    changeGame(type) {
      this.send("room-updated", { game: { type } });
    },
    updateSettings(settings) {
      this.send("room-updated", { game: { settings } });
    },
    updateQuest(currentQuest) {
      this.send("room-updated", { game: { currentQuest } });
    },
    percivalEnabled(enabled) {
      this.updateSettings({ percivalEnabled: enabled });
    },
    questLogEnabled(enabled) {
      this.updateSettings({ questLogEnabled: enabled });
    },
    morganaEnabled(enabled) {
      this.updateSettings({ morganaEnabled: enabled });
    },
    oberonEnabled(enabled) {
      this.updateSettings({ oberonEnabled: enabled });
    },
    proposePlayerForQuest(playerId) {
      this.updateQuest({ playerIdToPropose: playerId });
    },
    unproposePlayerForQuest(playerId) {
      this.updateQuest({ playerIdToUnpropose: playerId });
    },
    revealQuestVote(index) {
      this.updateQuest({ voteToReveal: index });
    },
    selectMerlinForId(playerId) {
      this.updateQuest({ merlinIdToPropose: playerId });
    },
    unselectMerlinForId(playerId) {
      this.updateQuest({ merlinIdToUnpropose: playerId });
    },
    joinSession(name) {
      this.name = name;
      this.joinError = null;
      this.send("player-joined", { name, roomId: this.roomId });
    },
    requestSeat(playerId) {
      this.send("seat-requested", { playerId, roomId: this.roomId });
    },
    answerSeatRequest(requestId, allow) {
      this.send("seat-answered", { requestId, allow });
    },
    playerApproveVote(approve) {
      this.send("player-updated", { approveProposal: approve, ready: true });
    },
    playerSucceedQuest(succeed) {
      this.send("player-updated", { succeedQuest: succeed, ready: true });
    },
    readyUp() {
      this.send("player-updated", { ready: true });
    },
    notReady() {
      this.send("player-updated", { ready: false });
    },
    endGame() {
      this.send("game-ended");
    }
  }
};
</script>
