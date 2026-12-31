<template>
  <div class="mx-auto flex min-h-dvh max-w-md flex-col">
    <header class="sticky top-0 z-1 border-b border-gold/20 bg-night px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-2">
      <slot name="top" />
    </header>
    <main class="flex flex-1 flex-col gap-4 px-4 py-5"><slot /></main>
    <footer class="sticky bottom-0 z-1 grid grid-cols-[4rem_1fr_4rem] items-center gap-2 border-t border-gold/20 bg-night px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
      <div><slot name="left" /></div>
      <div class="text-center"><slot name="action" /></div>
      <div><slot name="right" /></div>
    </footer>
  </div>
</template>

<script>
// The frame of every game screen: the state of the game at the top, one step in
// the middle, and what to do within reach of the thumb.
export default {
  name: "GameScreen"
};
</script>
