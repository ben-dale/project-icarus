<template>
  <details class="card bg-dark border border-primary text-light">
    <summary class="card-header text-center">Vote history ({{proposals.length}})</summary>
    <div class="card-body py-2">
      <p v-if="proposals.length == 0" class="mb-0 text-center">No team has been voted on yet.</p>
      <div v-for="(proposal, index) in newestFirst" :key="index" class="py-2">
        <div>
          <b>Quest {{proposal.questId}}: {{proposal.accepted ? 'accepted' : 'rejected'}}</b>
        </div>
        <div>{{names([proposal.leaderId])}} proposed {{names(proposal.playerIds)}}</div>
        <div>Approved: {{names(proposal.approvedIds) || 'nobody'}}</div>
        <div>Rejected: {{names(proposal.rejectedIds) || 'nobody'}}</div>
      </div>
    </div>
  </details>
</template>

<script>
import { joinNames, namesOf } from "@/names";

export default {
  name: "VoteHistory",
  props: {
    proposals: Array,
    players: Array
  },
  computed: {
    newestFirst() {
      return this.proposals.slice().reverse();
    }
  },
  methods: {
    names(ids) {
      return joinNames(namesOf(this.players, ids));
    }
  }
};
</script>
