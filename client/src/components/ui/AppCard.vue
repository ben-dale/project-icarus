<template>
  <section class="rounded-xl border border-gold/30 bg-surface p-4">
    <h2 v-if="title" class="mb-3 text-center font-title text-lg text-gold">{{title}}</h2>
    <slot />
  </section>
</template>

<script>
export default {
  name: "AppCard",
  props: {
    title: String
  }
};
</script>
