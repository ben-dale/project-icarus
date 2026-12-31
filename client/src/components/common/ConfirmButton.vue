<template>
  <button
    type="button"
    :class="['btn w-100', (asking ? 'btn-danger' : 'btn-secondary')]"
    @click="click"
  >{{asking ? confirmLabel : label}}</button>
</template>

<script>
// Needs a second tap within a few seconds.
export default {
  emits: ["confirm"],
  name: "ConfirmButton",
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
