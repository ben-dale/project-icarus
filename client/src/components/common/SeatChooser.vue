<template>
  <div class="card bg-dark border border-primary text-light text-center">
    <div class="card-body">
      <p v-if="pendingName">Waiting for the other players to allow that you are {{pendingName}}.</p>
      <template v-else>
        <p>This game has started. If you were playing, who are you? The other players have to allow it.</p>
        <button
          v-for="player in players"
          :key="player.id"
          type="button"
          class="btn btn-secondary w-100 mb-2"
          @click="$emit('choose', player.id)"
        >I am {{player.name}}</button>
        <p v-if="message" class="mt-2 mb-0">{{message}}</p>
      </template>
    </div>
  </div>
</template>

<script>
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
