<template>
  <div class="container">
    <div
      v-if="room && !isSeated && !room.game.closed && joinError != 'full'"
      class="row"
    >
      <div class="col-12">
        <div class="row my-3">
          <div class="col-12 col-lg-8 offset-lg-2 text-center">
            <h5 class="text-light">Enter your name</h5>
          </div>
        </div>
        <div class="row">
          <TextInput buttonText="Join" @submit="joinSession" :placeholder="'Name'" :length="8" />
        </div>
        <p v-if="joinError == 'name'" class="text-light text-center mt-3">Someone in this game already has that name. Please choose another.</p>
      </div>
    </div>
    <div
      v-if="room && !isSeated && room.game.closed && room.disconnectedPlayerIds.length > 0"
      class="row"
    >
      <div class="col-12">
        <SeatChooser class="mt-3" :players="room.absentPlayers || []" :pendingId="pendingSeatId" :refusal="seatRefusal" @choose="requestSeat" />
      </div>
    </div>
    <div
      v-if="room && !isSeated && room.game.closed && room.disconnectedPlayerIds.length == 0"
      class="row"
    >
      <RoomClosed />
    </div>

    <div v-if="isSeated && room.game.closed && absentPlayers.length > 0" class="row">
      <div class="col-12 pt-3 col-md-8 offset-md-2">
        <AbsentPlayers
          :players="absentPlayers"
          :playerId="playerId"
          :requests="room.seatRequests"
          @answer="answerSeatRequest"
          @end-game="endGame"
        />
      </div>
    </div>
    <div
      v-if="isSeated && room.game.screen == 'LOBBY'"
      class="row"
    >
      <Lobby
        :playerId="playerId"
        :room="room"
        :players="players"
        :isPlayerReady="isPlayerReady"
        :minPlayers="5"
        @percival-enabled="percivalEnabled"
        @oberon-enabled="oberonEnabled"
        @morgana-enabled="morganaEnabled"
        @quest-log-enabled="questLogEnabled"
        @player-ready="readyUp"
        @player-not-ready="notReady"
      />
    </div>

    <div
      v-if="isSeated && room.game.screen == 'ROLE_REVEAL'"
      class="row"
    >
      <RoleReveal
        :players="players"
        :isPlayerReady="isPlayerReady"
        :team="team"
        :role="role"
        :settings="room.game.settings"
        :metadata="metadata"
        @player-ready="readyUp"
        @player-not-ready="notReady"
      />
    </div>

    <div
      v-if="isSeated && room.game.screen == 'GAME'"
      class="row"
    >
      <Game
        :game="room.game"
        :players="players"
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
      />
    </div>

    
    <div v-if="roomMissing" class="row mt-3">
      <RoomClosed message="This game does not exist or has expired." />
    </div>
    <div v-if="room && !isSeated && !room.game.closed && joinError == 'full'" class="row mt-3">
      <RoomClosed message="This game is full." />
    </div>

  </div>
</template>

<script>
import AbsentPlayers from "@/components/common/AbsentPlayers.vue";
import SeatChooser from "@/components/common/SeatChooser.vue";
import RoomClosed from "@/components/common/RoomClosed.vue";
import TextInput from "@/components/common/TextInput.vue";
import Lobby from "@/components/common/Lobby.vue";
import RoleReveal from "@/components/avalon/RoleReveal.vue";
import Game from "@/components/avalon/Game.vue";
import { socket } from "@/socket";
import { loadSeat, saveSeat } from "@/seat";

export default {
  name: "AvalonGame",
  components: { AbsentPlayers, SeatChooser, TextInput, Lobby, RoleReveal, Game, RoomClosed },
  props: {
    roomId: String
  },
  data() {
    return {
      room: null,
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
    absentPlayers() {
      return this.room.disconnectedPlayerIds.map(this.getPlayerById).filter(p => p);
    },
    isPlayerReady() {
      const player = this.getPlayerById(this.playerId);
      return Boolean(player && player.ready);
    }
  },
  created() {
    this.name = loadSeat(this.roomId).name;
    this.listeners = {
      connect: this.enterRoom,
      seated: this.seated,
      unseated: this.unseated,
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
    updateSettings(settings) {
      socket.emit("room-updated", { game: { settings } });
    },
    updateQuest(currentQuest) {
      socket.emit("room-updated", { game: { currentQuest } });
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
      socket.emit("player-joined", { name, roomId: this.roomId });
    },
    requestSeat(playerId) {
      socket.emit("seat-requested", { playerId, roomId: this.roomId });
    },
    answerSeatRequest(requestId, allow) {
      socket.emit("seat-answered", { requestId, allow });
    },
    playerApproveVote(approve) {
      socket.emit("player-updated", { approveProposal: approve, ready: true });
    },
    playerSucceedQuest(succeed) {
      socket.emit("player-updated", { succeedQuest: succeed, ready: true });
    },
    readyUp() {
      socket.emit("player-updated", { ready: true });
    },
    notReady() {
      socket.emit("player-updated", { ready: false });
    },
    endGame() {
      socket.emit("game-ended");
    }
  }
};
</script>
