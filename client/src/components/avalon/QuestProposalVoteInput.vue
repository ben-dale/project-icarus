<template>
  <div class="col-12">
    <div class="card bg-primary text-light">
      <div class="card-body py-4 bg-dark text-center">
        <p class="card-text">{{organiser}} has proposed the following team:</p>
        <div class="row pb-3">
          <div
            v-for="(name, index) in names"
            :key="index"
            :class="['card-text mb-2 col-12']"
          >
            <div class="bg-primary py-1">{{name}}</div>
          </div>
        </div>
        <div class="row mb-4">
          <div class="col-12">
            <p class="card-text">Do you approve or reject this proposal?</p>
            <p
              class="card-text"
            >Everyone will see your vote. More than half of the players must approve, so a tie rejects the team.</p>
            <p
              class="card-text"
            >Evil wins if five teams in a row are rejected. Rejected so far: {{disagreements}}.</p>
          </div>
        </div>
        <div class="row">
          <div class="col-6">
            <button
              :class="[(vote == 'APPROVE' ? 'btn-info' : 'border-secondary'), 'btn text-white w-100 py-4 sim-approve-button']"
              @click="approve(true)"
            >Approve</button>
          </div>
          <div class="col-6">
            <button
              :class="[(vote == 'REJECT' ? 'btn-info' : 'border-secondary'), 'btn text-white w-100 py-4 sim-reject-button']"
              @click="approve(false)"
            >Reject</button>
          </div>
        </div>
      </div>
      <ActionBar :text="vote == '' ? 'Tap Approve or Reject to vote.' : waitingText + ' You can change your vote until then.'" />
    </div>
  </div>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";

export default {
  emits: ["player-approve-proposal"],
  name: "QuestProposalVoteInput",
  components: { ActionBar },
  props: {
    organiser: String,
    names: Array,
    disagreements: Number,
    vote: String,
    waitingText: String
  },
  methods: {
    approve(approve) {
      this.$emit("player-approve-proposal", approve);
    }
  }
};
</script>
