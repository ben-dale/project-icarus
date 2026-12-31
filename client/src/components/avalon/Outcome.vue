<template>
  <div class="col-md-12">
    <div :class="['card text-white text-center', (winner == 'EVIL' ? 'bg-danger' : 'bg-info')]">
      <div class="card-body py-4">
        <h4 class="card-title">{{outcome}}</h4>
        <p v-if="chosenName" class="card-text">The Assassin chose {{chosenName}}.</p>
      </div>
      <div class="card-body bg-dark">
        <div class="row">
          <div v-for="side in sides" :key="side.team" class="col-6">
            <h5>{{side.title}}</h5>
            <div v-for="player in side.players" :key="player.id" :class="['py-1 mb-2', side.color]">
              <div>{{player.name}}</div>
              <small>{{roleName(player.role)}}</small>
            </div>
          </div>
        </div>
        <ConfirmButton
          v-if="isOwner"
          class="mt-3"
          label="Back to the lobby to change roles or players"
          confirmLabel="Return everyone to the lobby?"
          @confirm="$emit('end-game')"
        />
      </div>
      <ActionBar :label="isPlayerReady ? '' : 'Play Again'" :text="waitingText" @action="$emit('player-ready')" />
    </div>
  </div>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";
import ConfirmButton from "@/components/common/ConfirmButton.vue";
import { ROLE_NAMES } from "@/roles";

export default {
  emits: ["player-ready", "end-game"],
  name: "Outcome",
  components: { ActionBar, ConfirmButton },
  props: {
    winner: String,
    outcome: String,
    chosenName: String, // who the Assassin took for Merlin, if it came to that
    players: Array,
    isOwner: Boolean,
    isPlayerReady: Boolean,
    waitingText: String
  },
  computed: {
    sides() {
      return [
        { team: "GOOD", title: "Good", color: "bg-info" },
        { team: "EVIL", title: "Evil", color: "bg-danger" }
      ].map(side => ({ ...side, players: this.players.filter(p => p.team == side.team) }));
    }
  },
  methods: {
    // "a Minion of Mordred" becomes "Minion of Mordred".
    roleName(role) {
      return (ROLE_NAMES[role] || "").replace(/^(a|the) /, "");
    }
  }
};
</script>
