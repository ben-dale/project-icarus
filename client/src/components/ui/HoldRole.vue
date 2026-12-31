<template>
  <button
    type="button"
    class="flex min-h-12 w-full touch-none flex-col items-center justify-center text-xs text-muted select-none [-webkit-touch-callout:none]"
    @pointerdown="show"
    @pointerup="held = false"
    @pointercancel="held = false"
    @lostpointercapture="held = false"
    @keydown.space.prevent="held = true"
    @keyup.space="held = false"
    @blur="held = false"
    @contextmenu.prevent
  >
    <GameIcon name="role" class="text-gold" />
    Hold: role
  </button>
  <div v-if="held" class="pointer-events-none fixed inset-0 z-10 grid place-items-center bg-black/70 p-6">
    <div class="w-full max-w-sm"><slot /></div>
  </div>
</template>

<script>
import GameIcon from "./GameIcon.vue";

// Shows its content only while the button is held, as others may be looking.
export default {
  name: "HoldRole",
  components: { GameIcon },
  data() {
    return { held: false };
  },
  methods: {
    show(event) {
      // Keeps the hold when the finger slips off the button.
      event.currentTarget.setPointerCapture?.(event.pointerId);
      this.held = true;
    }
  }
};
</script>
