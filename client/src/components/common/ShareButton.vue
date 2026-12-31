<template>
  <AppButton variant="quiet" @click="share">{{copied ? 'Copied!' : 'Share link'}}</AppButton>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";

// Shares the link to the current game: with the share menu on phones and
// tablets, and by copying it on computers.
export default {
  name: "ShareButton",
  components: { AppButton },
  props: {
    text: String // sent along with the link
  },
  data() {
    return { copied: false };
  },
  methods: {
    async share() {
      const url = window.location.href;
      if (navigator.share && window.matchMedia?.("(pointer: coarse)").matches) {
        try {
          await navigator.share({ text: this.text, url });
          return;
        } catch (err) {
          if (err.name == "AbortError") {
            return; // closed without choosing anything
          }
        }
      }
      await this.copy(url);
    },
    async copy(url) {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Not offered without HTTPS, as with make dev-phone, or not allowed.
        window.prompt("Copy this link:", url);
        return;
      }
      this.copied = true;
      setTimeout(() => (this.copied = false), 1000);
    }
  }
};
</script>
