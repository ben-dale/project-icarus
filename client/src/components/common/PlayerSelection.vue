<template>
  <div class="col-12">
    <div class="card bg-primary text-light">
      <div class="card-body py-4 bg-dark">
        <div class="row">
          <div class="col-12 text-center">
            <p v-for="(line, index) in body" :key="index">{{line}}</p>
          </div>
        </div>
        <div class="row">
          <div
            v-for="(player, index) in players"
            :key="index"
            :class="['col-6 mt-3']"
          >
            <button
              v-if="!proposedPlayerIds.includes(player.id)"
              :class="['sim-select-player-button-' + index, 'btn border-secondary text-white w-100']"
              v-on:click="onPlayerSelected(player.id)"
              :disabled="requiredPlayers == proposedPlayerIds.length"
            >{{player.name}}</button>
            <button
              v-if="proposedPlayerIds.includes(player.id)"
              :class="['sim-select-player-button-' + index, 'btn btn-info w-100']"
              v-on:click="onPlayerDeselected(player.id)"
            >{{player.name}}</button>
          </div>
        </div>
      </div>
      <ActionBar
        :label="buttonText"
        :disabled="requiredPlayers != proposedPlayerIds.length"
        @action="$emit('confirm')"
      />
    </div>
  </div>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";

export default {
  emits: ["confirm"],
  name: "PlayerSelection",
  components: { ActionBar },
  props: {
    body: Array,
    players: Array,
    requiredPlayers: Number,
    proposedPlayerIds: Array,
    buttonText: String,
    onPlayerSelected: Function,
    onPlayerDeselected: Function
  }
};
</script>
