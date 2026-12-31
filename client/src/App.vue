<template>
  <!-- Stays above the top strip of a game while scrolling. -->
  <div class="fixed inset-x-0 top-[env(safe-area-inset-top)] z-2 flex h-1" aria-hidden="true">
    <span class="flex-1 bg-good"></span>
    <span class="flex-1 bg-gold"></span>
    <span class="flex-1 bg-evil"></span>
  </div>
  <router-view />
</template>
