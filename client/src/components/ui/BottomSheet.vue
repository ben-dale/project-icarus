<template>
  <dialog
    ref="dialog"
    class="sheet mx-auto mt-auto mb-0 max-h-[80dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border-t border-gold/40 bg-surface p-0 text-ivory backdrop:bg-black/60"
    :aria-label="title"
    @close="$emit('close')"
    @click.self="$emit('close')"
  >
    <!-- The padding is in here, so that a tap on the dialog itself is always outside. -->
    <div class="flex items-center justify-between px-4 pt-3 pb-1">
      <h2 class="font-title text-lg text-gold">{{title}}</h2>
      <button type="button" class="grid size-11 place-items-center text-muted" aria-label="Close" @click="$emit('close')">
        <GameIcon name="cross" class="size-4!" />
      </button>
    </div>
    <div class="px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"><slot /></div>
  </dialog>
</template>

<script>
import GameIcon from "./GameIcon.vue";

// Slides up from the bottom. The parent decides whether it is open.
export default {
  emits: ["close"],
  name: "BottomSheet",
  components: { GameIcon },
  props: {
    open: Boolean,
    title: String
  },
  mounted() {
    this.update();
  },
  watch: {
    open: "update"
  },
  methods: {
    update() {
      const { dialog } = this.$refs;
      if (this.open == dialog.hasAttribute("open")) {
        return;
      }
      if (dialog.showModal) {
        this.open ? dialog.showModal() : dialog.close();
      } else {
        dialog.toggleAttribute("open", this.open); // old browsers
      }
    }
  }
};
</script>
