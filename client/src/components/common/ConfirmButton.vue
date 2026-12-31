<template>
  <AppButton :variant="asking ? 'danger' : 'quiet'" @click="click">{{asking ? confirmLabel : label}}</AppButton>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";

// Needs a second tap within a few seconds.
export default {
  emits: ["confirm"],
  name: "ConfirmButton",
  components: { AppButton },
  props: {
    label: String,
    confirmLabel: String
  },
  data() {
    return { asking: false };
  },
  beforeUnmount() {
    clearTimeout(this.timer);
  },
  methods: {
    click() {
      clearTimeout(this.timer);
      if (this.asking) {
        this.asking = false;
        this.$emit("confirm");
        return;
      }
      this.asking = true;
      this.timer = setTimeout(() => (this.asking = false), 4000);
    }
  }
};
</script>
