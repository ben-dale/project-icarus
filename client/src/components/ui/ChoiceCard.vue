<template>
  <button
    type="button"
    :aria-pressed="selected"
    :class="['flex min-h-32 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 p-4 transition-colors', (selected ? 'border-gold bg-gold text-ink' : 'border-gold/60 bg-surface text-ivory')]"
  >
    <GameIcon :name="icon" class="size-12!" />
    <span class="font-title text-lg">{{label}}</span>
  </button>
</template>

<script>
import GameIcon from "./GameIcon.vue";

// One of two answers. Looks the same whatever the answer is, so that a glance
// from the side gives away as little as possible.
export default {
  name: "ChoiceCard",
  components: { GameIcon },
  props: {
    icon: String,
    label: String,
    selected: Boolean
  }
};
</script>
