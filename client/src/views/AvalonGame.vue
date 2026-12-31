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
      </div>
    </div>
    <div
      v-if="room && !isSeated && room.game.closed && room.disconnectedPlayerIds.length > 0"
      class="row"
    >
      <div class="col-12">
        <div class="row my-3">
          <div class="col-12 col-lg-8 offset-lg-2 text-center">
            <h5 class="text-light">Enter your code</h5>
          </div>
        </div>
        <div class="row">
          <TextInput buttonText="Rejoin" @submit="rejoinSession" :placeholder="'Code'" />
        </div>
        <p v-if="joinError == 'code'" class="text-light text-center mt-3">That code is not valid. Ask the others for the current one.</p>
      </div>
    </div>
    <div
      v-if="room && !isSeated && room.game.closed && room.disconnectedPlayerIds.length == 0"
      class="row"
    >
      <RoomClosed />
    </div>

    <div
      v-if="isSeated && room.game.closed && room.disconnectedPlayerIds.length > 0"
    >
      <div class="row" v-for="player in getDisconnectedPlayers()" :key="player.id">
        <div class="col-12 py-3 col-md-8 offset-md-2">
          <div class="card bg-dark border border-primary">
            <div class="card-body text-light text-center">
              <p class="card-text">{{player.name}} has left the game.</p>
              <p class="card-text">The game will resume when {{player.name}} rejoins the game.</p>
              <p class="card-text">
                They may rejoin the game using the code
                <span
                  class="bg-primary px-2 py-1"
                >{{room.rejoinCodes[player.id]}}</span>
              </p>
            </div>
            <div class="card-footer bg-primary">
              <button
                @click="copyLinkAndCode(player)"
                :class="[(copiedId == player.id ? 'btn-primary' : 'btn-secondary'), 'btn btn-block']"
              >{{copiedId == player.id ? 'Copied!' : 'Copy link + code'}}</button>
            </div>
          </div>
        </div>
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
      v-if="isSeated && room.game.screen == 'ROLE_REVEAL' && room.disconnectedPlayerIds.length == 0"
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
      v-if="isSeated && room.game.screen == 'GAME' && room.disconnectedPlayerIds.length == 0"
      class="row"
    >
      <Game
        :game="room.game"
        :players="players"
        :team="team"
        :role="role"
        :vote="vote"
        :playerId="playerId"
        :isPlayerReady="isPlayerReady"
        @reveal-quest-vote="revealQuestVote"
        @propose-player-for-quest="proposePlayerForQuest"
        @unpropose-player-for-quest="unproposePlayerForQuest"
        @select-merlin-for-id="selectMerlinForId"
        @unselect-merlin-for-id="unselectMerlinForId"
        @player-ready="readyUp"
        @player-not-ready="notReady"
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

    <div class="row d-none d-lg-block">
      <Footer />
    </div>
  </div>
</template>

<script>
import RoomClosed from "@/components/common/RoomClosed.vue";
import TextInput from "@/components/common/TextInput.vue";
import Lobby from "@/components/common/Lobby.vue";
import RoleReveal from "@/components/avalon/RoleReveal.vue";
import Game from "@/components/avalon/Game.vue";
import Footer from "@/components/common/Footer.vue";
import { socket } from "@/socket";
import { loadSeat, saveSeat } from "@/seat";

export default {
  name: "AvalonGame",
  components: { TextInput, Lobby, RoleReveal, Game, RoomClosed, Footer },
  props: {
    roomId: String
  },
  data() {
    return {
      room: null,
      roomMissing: false,
      joinError: null, // 'full' or 'code'
      playerId: null, // set while this browser has a seat
      players: [],
      team: null,
      role: null,
      vote: null,
      metadata: [],
      copiedId: null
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
      socket.emit("get-room", {
        roomId: this.roomId,
        token: loadSeat(this.roomId).token
      });
    },
    seated({ playerId, token }) {
      this.playerId = playerId;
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
    getDisconnectedPlayers() {
      return this.room.disconnectedPlayerIds
        .map(pid => this.getPlayerById(pid))
        .filter(p => p);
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
      socket.emit("player-joined", { name, roomId: this.roomId });
    },
    rejoinSession(code) {
      this.joinError = null;
      socket.emit("player-rejoined", { code, roomId: this.roomId });
    },
    playerApproveVote(approve) {
      socket.emit("player-updated", { approveProposal: approve });
    },
    playerSucceedQuest(succeed) {
      socket.emit("player-updated", { succeedQuest: succeed });
    },
    readyUp() {
      socket.emit("player-updated", { ready: true });
    },
    notReady() {
      socket.emit("player-updated", { ready: false });
    },
    async copyLinkAndCode(player) {
      await navigator.clipboard.writeText(
        `Hey, ${player.name}! It looks like you left the game. Follow this link: ${window.location.href} and enter the code: ${this.room.rejoinCodes[player.id]}`
      );
      this.copiedId = player.id;
      setTimeout(() => (this.copiedId = null), 1000);
    }
  }
};
</script>
