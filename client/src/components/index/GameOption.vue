<template>
  <AppCard :title="name">
    <div class="grid gap-3 text-center">
      <p v-if="description">{{description}}</p>
      <p class="text-muted">Based on the original board game.</p>
      <p class="font-semibold">{{minPlayers}} - {{maxPlayers}} players{{teams == 0 ? '' : ', ' + teams + ' teams'}}</p>
      <p v-if="comingSoon" class="text-muted">Coming Soon!</p>
      <AppButton v-else @click="$emit('play')">Create lobby</AppButton>
    </div>
  </AppCard>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";
import AppCard from "@/components/ui/AppCard.vue";

export default {
  emits: ["play"],
  name: "GameOption",
  components: { AppButton, AppCard },
  props: {
    name: String,
    description: String,
    minPlayers: Number,
    maxPlayers: Number,
    teams: Number,
    image: String,
    comingSoon: Boolean
  }
};
</script>
