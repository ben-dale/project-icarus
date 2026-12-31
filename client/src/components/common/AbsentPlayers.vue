<template>
  <div class="card bg-dark border border-danger text-light">
    <div class="card-body text-center">
      <div v-for="player in players" :key="player.id" class="mb-3">
        <p class="mb-2">
          {{player.name}} has lost the connection. They come back by opening the game again, or from another browser with the code
          <span class="bg-primary px-2 py-1">{{rejoinCodes[player.id]}}</span>
        </p>
        <button
          type="button"
          @click="copyLinkAndCode(player)"
          :class="[(copiedId == player.id ? 'btn-primary' : 'btn-secondary'), 'btn w-100']"
        >{{copiedId == player.id ? 'Copied!' : 'Copy link + code'}}</button>
      </div>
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
  emits: ["end-game"],
  name: "AbsentPlayers",
  components: { ConfirmButton },
  props: {
    players: Array,
    rejoinCodes: Object
  },
  data() {
    return { copiedId: null };
  },
  methods: {
    async copyLinkAndCode(player) {
      await navigator.clipboard.writeText(
        `Hey, ${player.name}! It looks like you left the game. Follow this link: ${window.location.href} and enter the code: ${this.rejoinCodes[player.id]}`
      );
      this.copiedId = player.id;
      setTimeout(() => (this.copiedId = null), 1000);
    }
  }
};
</script>
