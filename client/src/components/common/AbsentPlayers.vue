<template>
  <div class="card bg-dark border border-danger text-light">
    <div class="card-body text-center">
      <div v-for="player in players" :key="player.id" class="mb-3">
        <p class="mb-2">{{player.name}} has lost the connection.</p>
        <div v-if="requestFor(player)">
          <p class="mb-2">
            Someone wants to take over {{player.name}}'s seat from another device and will see their role. Only allow it if you know that it is {{player.name}}.
            Allowed by {{requestFor(player).approvedIds.length}} of {{requestFor(player).needed}} players needed.
          </p>
          <div class="row">
            <div class="col-6">
              <button
                type="button"
                class="btn btn-success w-100"
                :disabled="requestFor(player).approvedIds.includes(playerId)"
                @click="$emit('answer', requestFor(player).id, true)"
              >Allow</button>
            </div>
            <div class="col-6">
              <button
                type="button"
                class="btn btn-danger w-100"
                @click="$emit('answer', requestFor(player).id, false)"
              >Deny</button>
            </div>
          </div>
        </div>
      </div>
      <p>They come back by opening the game again. On another device they open the link, and you then allow it.</p>
      <button
        type="button"
        @click="copyLink"
        :class="[(copied ? 'btn-primary' : 'btn-secondary'), 'btn w-100 mb-3']"
      >{{copied ? 'Copied!' : 'Copy link'}}</button>
      <ConfirmButton
        label="Back to the lobby without them"
        confirmLabel="End this game for everyone?"
        @confirm="$emit('end-game')"
      />
    </div>
  </div>
</template>

<script>
import ConfirmButton from "@/components/common/ConfirmButton.vue";

export default {
  emits: ["end-game", "answer"],
  name: "AbsentPlayers",
  components: { ConfirmButton },
  props: {
    players: Array,
    playerId: String, // of the player who is looking
    requests: Array
  },
  data() {
    return { copied: false };
  },
  methods: {
    requestFor(player) {
      return this.requests.find(r => r.playerId == player.id);
    },
    async copyLink() {
      await navigator.clipboard.writeText(window.location.href);
      this.copied = true;
      setTimeout(() => (this.copied = false), 1000);
    }
  }
};
</script>
