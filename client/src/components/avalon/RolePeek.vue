<template>
  <HoldRole :large="large" @viewed="$emit('viewed')">
    <RoleCard :team="team" :role="role" :settings="settings" :metadata="metadata" :players="players" />
  </HoldRole>
</template>

<script>
import RoleCard from "@/components/avalon/RoleCard.vue";
import HoldRole from "@/components/ui/HoldRole.vue";

export default {
  emits: ["viewed"],
  name: "RolePeek",
  components: { HoldRole, RoleCard },
  props: {
    team: String,
    role: String,
    settings: Object,
    metadata: Array,
    players: Array,
    large: Boolean
  }
};
</script>
