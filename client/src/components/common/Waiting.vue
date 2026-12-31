<template>
  <div class="col-12">
    <div class="card bg-primary text-light">
      <div class="card-body py-3 bg-dark text-center">
        <div class="row">
          <div class="col-12">
            <p v-for="(line, index) in lines" :key="index" class="card-text">{{line}}</p>
          </div>
        </div>
      </div>
      <div class="card-footer d-none d-lg-block">
        <ReadyButton :isPlayerReady="isPlayerReady" @player-ready="$emit('player-ready')" @player-not-ready="$emit('player-not-ready')" />
      </div>
    </div>
    <div class="fixed-bottom">
      <div class="card bg-primary rounded-0 d-none d-block d-lg-none">
        <div class="card-body pb-5">
          <ReadyButton :isPlayerReady="isPlayerReady" @player-ready="$emit('player-ready')" @player-not-ready="$emit('player-not-ready')" />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ReadyButton from "@/components/common/ReadyButton.vue";
export default {
  emits: ["player-not-ready", "player-ready"],
  name: "Waiting",
  components: { ReadyButton },
  props: {
    lines: Array,
    isPlayerReady: Boolean
  }
};
</script>
