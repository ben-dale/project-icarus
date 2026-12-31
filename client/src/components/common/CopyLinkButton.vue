<template>
  <AppButton variant="quiet" @click="copy">{{copied ? 'Copied!' : label}}</AppButton>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";

// Copies the link to the current game.
export default {
  name: "CopyLinkButton",
  components: { AppButton },
  props: {
    label: String
  },
  data() {
    return { copied: false };
  },
  methods: {
    async copy() {
      // Browsers only offer the clipboard over HTTPS, so not with make dev-phone.
      if (!navigator.clipboard) {
        window.prompt("Copy this link:", window.location.href);
        return;
      }
      await navigator.clipboard.writeText(window.location.href);
      this.copied = true;
      setTimeout(() => (this.copied = false), 1000);
    }
  }
};
</script>
