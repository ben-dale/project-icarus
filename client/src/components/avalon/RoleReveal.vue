<template>
  <GameScreen>
    <template #top><p class="py-1 text-center font-title text-lg text-gold">Project Icarus</p></template>
    <template #notice><slot /></template>
    <template #right>
      <GameMenu :roomId="roomId" :canEnd="isOwner" @end-game="$emit('end-game')" />
    </template>
    <section class="flex flex-1 flex-col gap-6">
      <StepHeading title="Your role" :lines="['Make sure that nobody else can see your screen. View your role, then tap Ready.']" />
      <RolePeek
        large
        :team="team"
        :role="role"
        :settings="settings"
        :metadata="metadata"
        :players="players"
        @viewed="viewed = true"
      />
      <PlayerGrid :players="players" showReady />
      <ActionBar>
        <ReadyButton
          :isPlayerReady="isPlayerReady"
          :disabled="!viewed && !isPlayerReady"
          @player-ready="$emit('player-ready')"
          @player-not-ready="$emit('player-not-ready')"
        />
      </ActionBar>
    </section>
  </GameScreen>
</template>

<script>
import GameMenu from "@/components/avalon/GameMenu.vue";
import RolePeek from "@/components/avalon/RolePeek.vue";
import ActionBar from "@/components/common/ActionBar.vue";
import PlayerGrid from "@/components/common/PlayerGrid.vue";
import ReadyButton from "@/components/common/ReadyButton.vue";
import GameScreen from "@/components/ui/GameScreen.vue";
import StepHeading from "@/components/ui/StepHeading.vue";

// The default slot is for notices below the top strip.
export default {
  emits: ["end-game", "player-not-ready", "player-ready"],
  name: "RoleReveal",
  components: { ActionBar, GameMenu, GameScreen, PlayerGrid, ReadyButton, RolePeek, StepHeading },
  props: {
    roomId: String,
    isOwner: Boolean,
    team: String,
    role: String,
    settings: Object,
    metadata: Array,
    players: Array,
    isPlayerReady: Boolean
  },
  data() {
    return { viewed: false };
  }
};
</script>
