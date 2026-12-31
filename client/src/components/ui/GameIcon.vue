<template>
  <!-- Only ever our own files, never anything a player typed. -->
  <span class="inline-block size-6 [&>svg]:size-full" aria-hidden="true" v-html="svg"></span>
</template>

<script>
const files = import.meta.glob("../../icons/*.svg", { query: "?raw", import: "default", eager: true });

// Decoration only: whatever an icon says must also be there as text.
export default {
  name: "GameIcon",
  props: {
    name: String
  },
  computed: {
    svg() {
      return files[`../../icons/${this.name}.svg`];
    }
  }
};
</script>
