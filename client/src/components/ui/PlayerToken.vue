<template>
  <component
    :is="selectable ? 'button' : 'div'"
    :type="selectable ? 'button' : undefined"
    :aria-pressed="selectable ? selected : undefined"
    :class="['flex min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1 disabled:opacity-40', { 'opacity-50': absent }]"
  >
    <span class="relative">
      <span
        :class="['grid size-14 place-items-center rounded-full before:content-[attr(data-initials)] border-2 text-lg font-semibold', (selected ? 'border-gold bg-gold text-ink' : selectable ? 'border-gold/60 bg-raised' : 'border-line bg-raised')]"
        :data-initials="initials"
      ></span>
      <span v-if="leader" class="absolute -top-2 left-1/2 grid size-6 -translate-x-1/2 place-items-center rounded-full bg-night text-gold">
        <GameIcon name="crown" class="size-5!" />
      </span>
      <span v-if="acted" class="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-ivory text-night">
        <GameIcon name="check" class="size-4!" />
      </span>
    </span>
    <span class="w-full truncate text-center text-sm">{{name}}</span>
    <span v-if="notes" class="sr-only">&nbsp;({{notes}})</span>
  </component>
</template>

<script>
import GameIcon from "./GameIcon.vue";

export default {
  name: "PlayerToken",
  components: { GameIcon },
  props: {
    name: String,
    leader: Boolean,
    acted: Boolean,
    absent: Boolean,
    selectable: Boolean,
    selected: Boolean
  },
  computed: {
    initials() {
      return [...this.name].slice(0, 2).join("");
    },
    // What the crown, tick and fading mean, for screen readers.
    notes() {
      return [this.leader && "leader", this.acted && "done", this.absent && "disconnected"].filter(n => n).join(", ");
    }
  }
};
</script>
