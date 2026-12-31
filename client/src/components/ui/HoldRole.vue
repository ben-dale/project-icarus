<template>
  <button
    type="button"
    :class="['flex w-full touch-none flex-col items-center justify-center select-none [-webkit-touch-callout:none]', (large ? 'min-h-48 gap-3 rounded-xl border-2 border-gold/60 bg-surface' : 'min-h-12 text-xs text-muted')]"
    @pointerdown="show"
    @pointerup="held = false"
    @pointercancel="held = false"
    @lostpointercapture="held = false"
    @keydown.space.prevent="reveal"
    @keyup.space="held = false"
    @blur="held = false"
    @contextmenu.prevent
  >
    <GameIcon name="role" :class="['text-gold', { 'size-16!': large }]" />
    {{large ? 'Hold to view my role' : 'Hold: role'}}
  </button>
  <div v-if="held" class="pointer-events-none fixed inset-0 z-10 grid place-items-center bg-black/80 p-4">
    <div class="w-full max-w-sm"><slot /></div>
  </div>
</template>

<script>
import GameIcon from "./GameIcon.vue";

// Shows its content only while the button is held, as others may be looking.
export default {
  name: "HoldRole",
  emits: ["viewed"],
  components: { GameIcon },
  props: {
    large: Boolean
  },
  data() {
    return { held: false };
  },
  methods: {
    show(event) {
      // Keeps the hold when the finger slips off the button.
      event.currentTarget.setPointerCapture?.(event.pointerId);
      this.reveal();
    },
    reveal() {
      this.held = true;
      this.$emit("viewed");
    }
  }
};
</script>
