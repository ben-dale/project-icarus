<template>
  <AppCard class="text-center">
    <p class="py-6">{{message}}</p>
    <a href="/" class="block py-2 text-gold underline">To the home page</a>
  </AppCard>
</template>

<script>
import AppCard from "@/components/ui/AppCard.vue";

export default {
  name: "RoomClosed",
  components: { AppCard },
  props: {
    message: {
      type: String,
      default: "The game has started and can no longer be joined."
    }
  }
};
</script>
