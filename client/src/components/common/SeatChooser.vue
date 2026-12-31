<template>
  <AppCard class="text-center">
    <p v-if="pendingName">Waiting for the other players to allow that you are {{pendingName}}.</p>
    <template v-else>
      <p class="mb-4">This game has started. If you were playing, who are you? The other players have to allow it.</p>
      <AppButton
        v-for="player in players"
        :key="player.id"
        class="mb-2"
        variant="quiet"
        @click="$emit('choose', player.id)"
      >I am {{player.name}}</AppButton>
      <p v-if="message" class="mt-2" role="status">{{message}}</p>
    </template>
  </AppCard>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";
import AppCard from "@/components/ui/AppCard.vue";

const MESSAGES = {
  busy: "Someone is already asking for this seat. Try again in a moment.",
  denied: "The other players did not allow it.",
  timeout: "Not enough players allowed it in time.",
  returned: "This player has come back on their own device."
};

// For someone who opens a running game without having a seat in this browser.
export default {
  emits: ["choose"],
  name: "SeatChooser",
  components: { AppButton, AppCard },
  props: {
    players: Array,
    pendingId: String,
    refusal: String
  },
  computed: {
    pendingName() {
      return this.players.find(p => p.id == this.pendingId)?.name;
    },
    message() {
      return MESSAGES[this.refusal];
    }
  }
};
</script>
