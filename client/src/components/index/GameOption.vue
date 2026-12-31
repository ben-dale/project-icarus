<template>
  <AppCard :title="name">
    <div class="grid gap-3 text-center">
      <p v-if="description">{{description}}</p>
      <p class="text-muted">Based on the original board game.</p>
      <p class="font-semibold">{{minPlayers}} - {{maxPlayers}} players{{teams == 0 ? '' : ', ' + teams + ' teams'}}</p>
      <p v-if="comingSoon" class="text-muted">Coming Soon!</p>
      <AppButton v-else @click="$emit('play')">Create lobby</AppButton>
      <div v-for="variant in variants" :key="variant.type" class="mt-2 grid gap-3 border-t border-line pt-4">
        <p class="text-xs text-muted">Also as</p>
        <h3 class="font-title text-gold">{{variant.name}}</h3>
        <p>{{variant.description}}</p>
        <AppButton variant="quiet" @click="$emit('play', variant.type)">Create {{variant.name}} lobby</AppButton>
      </div>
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
    variants: Array, // games based on this one: { type, name, description }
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
