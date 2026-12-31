<template>
  <div>
    <button
      type="button"
      class="mt-2 min-h-11 w-full rounded-lg border border-line bg-raised px-3 py-1 text-sm"
      @click="open = true"
    >
      {{joinNames(players.map(p => p.name))}} {{players.length == 1 ? 'has' : 'have'}} lost the connection.
      <span class="text-gold underline">{{unanswered.length > 0 ? 'Allow a return?' : 'What now?'}}</span>
    </button>
    <BottomSheet title="Missing players" :open="open" @close="open = false">
      <div v-for="{ player, request } in returning" :key="player.id" class="mb-4 rounded-lg border border-gold/30 p-3">
        <p class="mb-3">
          Someone wants to take over {{player.name}}'s seat from another device and will see their role. Only allow it if you know that it is {{player.name}}.
          Allowed by {{request.approvedIds.length}} of {{request.needed}} players needed.
        </p>
        <div class="grid grid-cols-2 gap-3">
          <AppButton :disabled="request.approvedIds.includes(playerId)" @click="answer(request, true)">Allow</AppButton>
          <AppButton variant="quiet" @click="answer(request, false)">Deny</AppButton>
        </div>
      </div>
      <p class="mb-4">They can open the game again to come back. On another device, they open the link or enter the code <b class="tracking-widest">{{roomId}}</b>, and you then allow it.</p>
      <div class="grid gap-3">
        <ShareButton :text="`Come back to our game of ${words.name}.`" />
        <ConfirmButton
          v-if="canEnd"
          label="Back to the lobby without them"
          confirmLabel="End this game for everyone?"
          @confirm="$emit('end-game')"
        />
        <p v-else>{{ownerName}} can take everyone back to the lobby.</p>
      </div>
    </BottomSheet>
  </div>
</template>

<script>
import ConfirmButton from "@/components/common/ConfirmButton.vue";
import ShareButton from "@/components/common/ShareButton.vue";
import AppButton from "@/components/ui/AppButton.vue";
import BottomSheet from "@/components/ui/BottomSheet.vue";
import { joinNames } from "@/names";
import { injectWords } from "@/games";

// A slim notice that opens the details. They open by themselves when someone
// asks for a seat, because that needs an answer.
export default {
  emits: ["end-game", "answer"],
  name: "AbsentPlayers",
  inject: injectWords,
  components: { AppButton, BottomSheet, ConfirmButton, ShareButton },
  props: {
    roomId: String,
    ownerName: String,
    canEnd: Boolean,
    players: Array,
    playerId: String, // of the player who is looking
    requests: Array
  },
  data() {
    return { open: false };
  },
  computed: {
    returning() {
      return this.players
        .map(player => ({ player, request: this.requests.find(r => r.playerId == player.id) }))
        .filter(({ request }) => request);
    },
    unanswered() {
      return this.requests.filter(r => !r.approvedIds.includes(this.playerId)).map(r => r.id);
    }
  },
  watch: {
    unanswered: {
      immediate: true,
      handler(ids, before = []) {
        if (ids.some(id => !before.includes(id))) {
          this.open = true;
        }
      }
    }
  },
  methods: {
    joinNames,
    answer(request, allow) {
      this.$emit("answer", request.id, allow);
      this.open = this.unanswered.some(id => id != request.id);
    }
  }
};
</script>
