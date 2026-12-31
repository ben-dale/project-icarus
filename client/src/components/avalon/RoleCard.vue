<template>
  <div>
    <div class="card bg-dark border-primary text-center">
      <h5
        :class="['sim-role text-white card-header', (team == 'GOOD' ? 'sim-role-good bg-info' : 'sim-role-bad bg-danger')]"
      >You are {{roleName}}</h5>
      <div class="card-body text-white">
        <p v-for="(line, index) in lines" :key="index" class="card-text">{{line}}</p>
      </div>
    </div>
    <div v-if="knownPlayersTitle" class="card bg-dark border border-primary text-light mt-3">
      <h5 class="card-header border-primary text-center">{{knownPlayersTitle}}</h5>
      <div class="card-body">
        <div class="row justify-content-center">
          <div v-for="(name, index) in knownPlayers" :key="index" class="col-6">
            <p
              :class="['text-center card-text py-1 mb-2', (role == 'PERCIVAL' ? 'bg-info' : 'sim-team-mate bg-danger')]"
            >{{name}}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ROLE_NAMES, roleLines } from "@/roles";
import { namesOf } from "@/names";

export default {
  name: "RoleCard",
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
          return "";
        case "PERCIVAL":
          return this.settings.morganaEnabled ? "Merlin or Morgana" : "Merlin";
        default:
          return "Evil Team";
      }
    }
  }
};
</script>
