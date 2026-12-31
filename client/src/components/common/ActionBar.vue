<template>
  <div class="card-footer d-none d-lg-block text-center">
    <button
      v-if="label"
      type="button"
      class="btn btn-success w-100"
      :disabled="disabled"
      @click="$emit('action')"
    >{{label}}</button>
    <span v-else>{{text}}</span>
  </div>
  <div class="fixed-bottom d-lg-none">
    <div class="card bg-primary text-light text-center rounded-0">
      <div class="card-body pb-5">
        <button
          v-if="label"
          type="button"
          class="btn btn-success w-100"
          :disabled="disabled"
          @click="$emit('action')"
        >{{label}}</button>
        <span v-else>{{text}}</span>
      </div>
    </div>
  </div>
</template>

<script>
// The bottom of a game card, which sticks to the bottom of the screen on
// phones: the button of a player who has to act, or else what the game is
// waiting for.
export default {
  emits: ["action"],
  name: "ActionBar",
  props: {
    label: String,
    text: String,
    disabled: Boolean
  }
};
</script>
