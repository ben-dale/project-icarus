<template>
  <SampleFrame>
    <div class="text-center">
      <h1 class="font-title text-2xl text-gold">Choose a team</h1>
      <p class="mt-1 text-muted">You lead Quest 3. Pick 3 players.</p>
    </div>
    <div class="grid grid-cols-3 gap-x-2 gap-y-4">
      <PlayerToken
        v-for="player in players"
        :key="player.id"
        :name="player.name"
        :leader="player.id == '0'"
        selectable
        :selected="team.includes(player.id)"
        :disabled="team.length == 3 && !team.includes(player.id)"
        @click="toggle(player.id)"
      />
    </div>
    <template #action>
      <AppButton :disabled="team.length < 3">Propose team {{team.length}}/3</AppButton>
    </template>
  </SampleFrame>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";
import PlayerToken from "@/components/ui/PlayerToken.vue";
import SampleFrame from "./SampleFrame.vue";
import { players } from "./sample";

export default {
  name: "TeamScreen",
  components: { AppButton, PlayerToken, SampleFrame },
  data() {
    return { players, team: ["0"] };
  },
  methods: {
    toggle(id) {
      this.team = this.team.includes(id) ? this.team.filter(i => i != id) : [...this.team, id];
    }
  }
};
</script>
