<template>
  <section class="flex flex-1 flex-col gap-4">
    <div :class="['rounded-xl p-4 text-center', (winner == 'EVIL' ? 'bg-evil' : 'bg-good')]">
      <GameIcon :name="winner == 'EVIL' ? 'dagger' : words.goodIcon" class="size-12!" />
      <h1 class="mt-2 font-title text-xl">{{outcome}}</h1>
      <p v-if="chosenName" class="mt-2">The Assassin chose {{chosenName}}.</p>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div v-for="side in sides" :key="side.team" class="rounded-xl border border-line bg-surface p-3 text-center">
        <h2 :class="['mb-3 flex items-center justify-center gap-2 rounded-lg py-1 font-semibold', side.color]">
          <GameIcon :name="side.icon" class="size-5!" />{{side.title}}
        </h2>
        <ul class="grid gap-3">
          <li v-for="player in side.players" :key="player.id" :class="{ 'opacity-50': player.absent }">
            <p class="font-semibold">{{player.name}}</p>
            <p class="text-sm text-muted">{{roleName(player.role)}}</p>
          </li>
        </ul>
      </div>
    </div>
    <ConfirmButton
      v-if="isOwner"
      label="Back to the lobby to change roles or players"
      confirmLabel="Return everyone to the lobby?"
      @confirm="$emit('end-game')"
    />
    <ActionBar :label="isPlayerReady ? '' : 'Play Again'" :text="waitingText" @action="$emit('player-ready')" />
  </section>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";
import ConfirmButton from "@/components/common/ConfirmButton.vue";
import GameIcon from "@/components/ui/GameIcon.vue";
import { ROLE_NAMES } from "@/roles";
import { injectWords } from "@/games";

export default {
  emits: ["player-ready", "end-game"],
  name: "Outcome",
  inject: injectWords,
  components: { ActionBar, ConfirmButton, GameIcon },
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
        { team: "GOOD", title: this.words.good, color: "bg-good", icon: this.words.goodIcon },
        { team: "EVIL", title: this.words.evil, color: "bg-evil", icon: "dagger" }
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
