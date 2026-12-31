<template>
  <div>
    <button
      type="button"
      class="btn border-secondary text-white w-100 role-peek-button"
      @pointerdown="show"
      @pointerup="hide"
      @pointercancel="hide"
      @lostpointercapture="hide"
      @keydown.space.prevent="held = true"
      @keyup.space="hide"
      @blur="hide"
      @contextmenu.prevent
    >{{held ? 'Release to hide' : 'Hold to view my role'}}</button>
    <RoleCard
      v-if="held"
      class="mt-3"
      :team="team"
      :role="role"
      :settings="settings"
      :metadata="metadata"
      :players="players"
    />
  </div>
</template>

<script>
import RoleCard from "@/components/avalon/RoleCard.vue";

// Shows the role only while the button is held, as others may be looking.
export default {
  name: "RolePeek",
  components: { RoleCard },
  props: {
    team: String,
    role: String,
    settings: Object,
    metadata: Array,
    players: Array
  },
  data() {
    return { held: false };
  },
  methods: {
    show(event) {
      // Keeps the hold when the finger slips off the button.
      event.currentTarget.setPointerCapture?.(event.pointerId);
      this.held = true;
    },
    hide() {
      this.held = false;
    }
  }
};
</script>

<style scoped>
.role-peek-button {
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
</style>
