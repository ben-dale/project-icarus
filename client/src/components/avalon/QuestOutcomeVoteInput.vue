<template>
  <div class="col-12">
    <div class="card bg-primary text-light">
      <div class="card-body py-4 bg-dark text-center">
        <div class="row">
          <div class="col-12">
            <p class="card-text">This quest contains the following players:</p>
            <div class="row pb-3">
              <div
                v-for="(player, index) in names"
                :key="index"
                :class="['card-text mb-2 col-12']"
              >
                <div class="py-1 bg-primary">{{player}}</div>
              </div>
            </div>
            <div class="row mb-4">
              <div class="col-12">
                <p
                  class="card-text"
                >How would you like to proceed? Your vote will be kept anonymous.</p>
                <p v-if="!isEvil" class="card-text">Good players can only choose Succeed.</p>
                <p v-if="sabotagesToFail > 1" class="card-text">This quest only fails with two Sabotages.</p>
              </div>
            </div>
            <div class="row">
              <div class="col-6">
                <button
                  :class="[(choice == 'SUCCEED' ? 'btn-info' : 'border-secondary'), 'btn text-white w-100 py-4 sim-succeed-button']"
                  :disabled="confirmed"
                  @click="selected = 'SUCCEED'"
                >Succeed</button>
              </div>
              <div class="col-6">
                <button
                  :class="[(choice == 'SABOTAGE' ? 'btn-danger' : 'border-secondary'), 'btn text-white w-100 py-4 sim-sabotage-button']"
                  :disabled="!isEvil || confirmed"
                  @click="selected = 'SABOTAGE'"
                >Sabotage</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ActionBar v-if="confirmed" :text="waitingText" />
      <ActionBar
        v-else
        label="Confirm"
        :disabled="choice == ''"
        @action="$emit('player-succeed-quest', choice == 'SUCCEED')"
      />
    </div>
  </div>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";

export default {
  emits: ["player-succeed-quest"],
  name: "QuestOutcomeVoteInput",
  components: { ActionBar },
  props: {
    isEvil: Boolean,
    sabotagesToFail: Number,
    names: Array,
    vote: String, // empty until it is confirmed
    waitingText: String
  },
  data() {
    return { selected: "" };
  },
  computed: {
    confirmed() {
      return Boolean(this.vote);
    },
    choice() {
      return this.vote || this.selected;
    }
  }
};
</script>
