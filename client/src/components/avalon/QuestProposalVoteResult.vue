<template>
  <div class="col-12">
    <div class="card bg-primary text-light">
      <h5
        :class="['card-header text-center text-white', (proposalAccepted ? 'bg-info' : 'bg-danger')]"
      >Team {{proposalAccepted ? 'accepted' : 'rejected'}}</h5>
      <div class="card-body bg-dark text-center">
        <p>Proposed team: {{joinNames(names)}}</p>
        <div class="row">
          <div class="col-6">
            <div class="row">
              <div class="col-12">
                <p class="card-text">Approve</p>
              </div>
            </div>
            <hr class="border border-primary" />
            <div class="row">
              <div
                class="col-12 mt-2"
                v-for="(player, index) in players.filter(p => p.vote == 'APPROVE')"
                :key="index"
              >
                <div class="card-text bg-primary py-1">{{player.name}}</div>
              </div>
            </div>
          </div>
          <div class="col-6">
            <div class="row">
              <div class="col-12">
                <p class="card-text">Reject</p>
              </div>
            </div>
            <hr class="border border-primary" />
            <div class="row">
              <div
                class="col-12 mt-2"
                v-for="(player, index) in players.filter(p => p.vote == 'REJECT')"
                :key="index"
              >
                <div class="card-text bg-primary py-1">{{player.name}}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ActionBar :label="canContinue ? 'Continue' : ''" :text="waitingText" @action="$emit('player-ready')" />
    </div>
  </div>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";
import { joinNames } from "@/names";

export default {
  emits: ["player-ready"],
  name: "QuestProposalVoteResult",
  components: { ActionBar },
  props: {
    names: Array,
    players: Array,
    proposalAccepted: Boolean,
    canContinue: Boolean,
    waitingText: String
  },
  methods: { joinNames }
};
</script>
