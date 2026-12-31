<template>
  <div class="flex flex-wrap justify-center gap-y-3">
    <PlayerToken
      v-for="player in players"
      :key="player.id"
      :class="['shrink-0', (many ? 'basis-1/4' : 'basis-1/3')]"
      :name="player.name"
      :leader="player.id == leaderId"
      :acted="showReady && player.ready"
      :absent="player.absent"
      :selectable="selectable && player.id != fixedId"
      :selected="selectable && selectedIds.includes(player.id)"
      :disabled="selectable && full && !selectedIds.includes(player.id)"
      @click="selectable && player.id != fixedId && $emit('toggle', player.id)"
    />
  </div>
</template>

<script>
import PlayerToken from "@/components/ui/PlayerToken.vue";

export default {
  emits: ["toggle"],
  name: "PlayerGrid",
  components: { PlayerToken },
  props: {
    players: Array,
    leaderId: String,
    showReady: Boolean, // tick those who are done
    selectable: Boolean,
    fixedId: String, // cannot be selected
    selectedIds: { type: Array, default: () => [] },
    full: Boolean // nobody else can be selected
  },
  computed: {
    many() {
      return this.players.length > 6;
    }
  }
};
</script>
