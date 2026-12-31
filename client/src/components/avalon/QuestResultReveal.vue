<template>
  <div class="col-12">
    <div class="card bg-primary text-light">
      <div class="card-body bg-dark text-center">
        <div class="row">
          <div class="col-12">
            <h5 v-if="questResult != ''">The quest has {{questResult == 'FAIL' ? 'failed' : 'succeeded'}}.</h5>
            <p v-if="!playerIsOrganiser">{{organiserName}} is revealing the results of the quest...</p>
            <p v-if="playerIsOrganiser">You are revealing the results of the quest to everyone.</p>
            <p v-if="sabotagesToFail > 1">This quest only fails with two Sabotages.</p>
          </div>
        </div>

        <div class="row">
          <div
            v-for="(result, index) in results"
            :key="index"
            :class="['col-12 mt-2']"
          >
            <button
              v-if="!result.revealed"
              :class="['sim-reveal-button-' + index, 'btn btn-secondary btn py-3 w-100']"
              v-on:click="revealQuestVote(index)"
              :disabled="!playerIsOrganiser"
            >Reveal</button>
            <button
              v-if="result.revealed && result.choice === 'SUCCEED'"
              class="btn btn-info btn py-3 w-100"
              disabled
            >Succeed</button>
            <button
              v-if="result.revealed && result.choice === 'SABOTAGE'"
              class="btn btn-danger btn py-3 w-100"
              disabled
            >Sabotage</button>
          </div>
        </div>
      </div>
      <ActionBar
        :label="playerIsOrganiser ? 'Continue' : ''"
        :disabled="questResult == ''"
        :text="waitingText"
        @action="$emit('player-ready')"
      />
    </div>
  </div>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";

export default {
  emits: ["player-ready", "reveal-quest-vote"],
  name: "QuestResultReveal",
  components: { ActionBar },
  props: {
    playerIsOrganiser: Boolean,
    organiserName: String,
    results: Array,
    questResult: String,
    sabotagesToFail: Number,
    waitingText: String
  },
  methods: {
    revealQuestVote(index) {
      this.$emit("reveal-quest-vote", index);
    }
  }
};
</script>

<style scoped>
.btn-danger:disabled,
.btn-info:disabled {
  opacity: 1;
}
</style>
