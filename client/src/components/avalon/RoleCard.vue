<template>
  <!-- The same colours for every role, so that a glance from the side gives nothing away. -->
  <AppCard :title="'You are ' + roleName">
    <p class="mb-3 flex items-center justify-center gap-2 text-sm text-muted">
      <GameIcon :name="team == 'GOOD' ? words.goodIcon : 'dagger'" class="size-4!" />
      You play for {{team == 'GOOD' ? words.forGood : words.forEvil}}
    </p>
    <p v-for="(line, index) in lines" :key="index" class="mb-2 text-sm">{{line}}</p>
    <template v-if="knownPlayersTitle">
      <h3 class="mt-4 mb-2 text-center font-semibold">{{knownPlayersTitle}}</h3>
      <ul class="flex flex-wrap justify-center gap-2">
        <li
          v-for="(name, index) in knownPlayers"
          :key="index"
          :class="['rounded-lg border border-line bg-raised px-3 py-1', { 'sim-team-mate': role != 'PERCIVAL' }]"
        >{{name}}</li>
      </ul>
    </template>
  </AppCard>
</template>

<script>
import AppCard from "@/components/ui/AppCard.vue";
import GameIcon from "@/components/ui/GameIcon.vue";
import { ROLE_NAMES, roleLines } from "@/roles";
import { namesOf } from "@/names";
import { injectWords } from "@/games";

export default {
  name: "RoleCard",
  inject: injectWords,
  components: { AppCard, GameIcon },
  props: {
    team: String,
    role: String,
    settings: Object,
    metadata: Array,
    players: Array
  },
  computed: {
    roleName() {
      return ROLE_NAMES[this.role];
    },
    lines() {
      return roleLines(this.role, this.settings);
    },
    knownPlayers() {
      return namesOf(this.players, this.metadata);
    },
    // Empty for roles that do not know anyone.
    knownPlayersTitle() {
      switch (this.role) {
        case "GUARD":
        case "OBERON":
        case "RESISTANCE":
          return "";
        case "PERCIVAL":
          return this.settings.morganaEnabled ? "Merlin or Morgana" : "Merlin";
        default:
          return this.words.evilTeam;
      }
    }
  }
};
</script>
