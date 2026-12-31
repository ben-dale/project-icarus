<template>
  <div class="row text-center">
    <div
      v-for="(player) in players"
      class="col-4"
      :key="player.id"
    >
      <p
        :class="[(player.ready ? 'bg-success' : 'bg-primary'), 'mb-3 py-1 px-1 text-white text-truncate']"
      >{{player.name}}</p>
    </div>
    <div
      v-for="i in maxPlayers - players.length"
      class="col-4"
      :key="i"
    >
      <p
        v-if="showEmptySpaces"
        class="py-1 mb-3 border-primary border"
      >‏‏‎ ‎</p>
    </div>
  </div>
</template>
<script>
export default {
  name: "PlayerReadyBar",
  props: {
    players: Array,
    maxPlayers: {
      type: Number,
      default: 10
    },
    nameColSpan: {
      type: Number,
      default: 4
    },
    showEmptySpaces: Boolean
  }
};
</script>
