<template>
  <div class="col-12 mobile-bottom-page-padding">
    <div class="row mt-3 mb-2">
      <div class="col-md-12 col-lg-6 offset-lg-3">
        <div class="card bg-dark border border-primary">
          <div class="card-body pb-1">
            <PlayerReadyBar :nameColSpan="4" :players="players" />
          </div>
        </div>
      </div>
    </div>
    <div class="row">
      <div class="col-md-12 col-lg-6 offset-lg-3 mt-1">
        <RoleCard :team="team" :role="role" :settings="settings" :metadata="metadata" :players="players" />
      </div>
    </div>

    <div class="row mt-3 d-none d-lg-block">
      <div class="col-6 offset-3">
        <ReadyButton :isPlayerReady="isPlayerReady" @player-ready="$emit('player-ready')" @player-not-ready="$emit('player-not-ready')" />
      </div>
    </div>

    <div class="fixed-bottom">
      <div class="card bg-primary rounded-0 d-block d-lg-none">
        <div class="card-body pb-5">
          <ReadyButton :isPlayerReady="isPlayerReady" @player-ready="$emit('player-ready')" @player-not-ready="$emit('player-not-ready')" />
        </div>
      </div>
    </div>
  </div>
</template>
<script>
import PlayerReadyBar from "@/components/common/PlayerReadyBar.vue";
import ReadyButton from "@/components/common/ReadyButton.vue";
import RoleCard from "@/components/avalon/RoleCard.vue";

export default {
  emits: ["player-not-ready", "player-ready"],
  name: "RoleReveal",
  components: { PlayerReadyBar, ReadyButton, RoleCard },
  props: {
    team: String,
    role: String,
    settings: Object,
    metadata: Array,
    players: Array,
    isPlayerReady: Boolean
  }
};
</script>
