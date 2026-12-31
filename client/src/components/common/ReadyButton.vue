<template>
  <AppButton :variant="isPlayerReady ? 'quiet' : 'primary'" :disabled="disabled" @click="click">{{isPlayerReady ? 'Not ready' : 'Ready'}}</AppButton>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";

export default {
  emits: ["player-not-ready", "player-ready"],
  name: "ReadyButton",
  components: { AppButton },
  props: {
    isPlayerReady: Boolean,
    disabled: Boolean
  },
  methods: {
    click: function() {
      this.isPlayerReady
        ? this.$emit("player-not-ready")
        : this.$emit("player-ready");
    }
  }
};
</script>
