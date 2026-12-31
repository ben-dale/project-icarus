<template>
  <div class="mx-auto flex min-h-dvh max-w-md flex-col">
    <header class="sticky top-0 z-1 border-b border-gold/20 bg-night px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-2">
      <slot name="top">
        <a href="/" class="block py-1 text-center font-title text-lg text-gold">Project Icarus</a>
      </slot>
      <slot name="notice" />
    </header>
    <main class="flex flex-1 flex-col gap-4 px-4 py-5"><slot /></main>
    <footer
      v-if="!plain"
      class="sticky bottom-0 z-1 flex min-h-16 items-center gap-2 border-t border-gold/20 bg-night px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
    >
      <div v-if="$slots.left" class="w-16 shrink-0"><slot name="left" /></div>
      <div ref="action" class="min-w-0 flex-1 text-center"></div>
      <div v-if="$slots.right" class="w-16 shrink-0"><slot name="right" /></div>
    </footer>
  </div>
</template>

<script>
import { computed } from "vue";

// The frame of every screen: the state of the game at the top, one step in the
// middle, and what to do within reach of the thumb. The step fills the bottom
// with an ActionBar.
export default {
  name: "GameScreen",
  props: {
    plain: Boolean // nothing at the bottom
  },
  provide() {
    return { actionArea: computed(() => this.actionArea) };
  },
  data() {
    return { actionArea: null };
  },
  mounted() {
    this.actionArea = this.$refs.action;
  }
};
</script>
