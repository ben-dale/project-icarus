<template>
  <div class="text-center">
    <h1 class="font-title text-2xl text-gold">{{title}}</h1>
    <p v-for="(line, index) in lines" :key="index" class="mt-2 text-muted">{{line}}</p>
  </div>
</template>

<script>
export default {
  name: "StepHeading",
  props: {
    title: String,
    lines: { type: Array, default: () => [] }
  }
};
</script>
