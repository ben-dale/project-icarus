<template>
  <button
    type="button"
    :class="['min-h-12 w-full rounded-lg px-4 py-2 font-semibold transition-colors disabled:opacity-50', look]"
  ><slot /></button>
</template>

<script>
const LOOKS = {
  primary: "bg-gold text-ink",
  quiet: "border border-line bg-surface text-ivory",
  danger: "bg-evil text-ivory"
};

export default {
  name: "AppButton",
  props: {
    variant: { type: String, default: "primary" }
  },
  computed: {
    look() {
      return LOOKS[this.variant];
    }
  }
};
</script>
