<template>
  <Teleport v-if="actionArea" :to="actionArea">
    <slot>
      <AppButton v-if="label" :disabled="disabled" @click="$emit('action')">{{label}}</AppButton>
      <p v-else class="text-sm" role="status">{{text}}</p>
    </slot>
  </Teleport>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";

// Fills the bottom of the surrounding GameScreen: the button of a player who
// has to act, or else what the game is waiting for.
export default {
  emits: ["action"],
  name: "ActionBar",
  components: { AppButton },
  inject: {
    actionArea: { default: null }
  },
  props: {
    label: String,
    text: String,
    disabled: Boolean
  }
};
</script>
