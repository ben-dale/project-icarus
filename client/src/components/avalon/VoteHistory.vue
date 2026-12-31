<template>
  <div>
    <p v-if="proposals.length == 0">No team has been voted on yet.</p>
    <div v-for="(proposal, index) in newestFirst" :key="index" class="border-t border-line py-3">
      <p class="font-semibold">{{capitalized(words.quest)}} {{proposal.questId}}: {{proposal.accepted ? 'accepted' : 'rejected'}}</p>
      <p>{{names([proposal.leaderId])}} proposed {{names(proposal.playerIds)}}</p>
      <p class="text-muted">Approved: {{names(proposal.approvedIds) || 'nobody'}}</p>
      <p class="text-muted">Rejected: {{names(proposal.rejectedIds) || 'nobody'}}</p>
    </div>
  </div>
</template>

<script>
import { joinNames, namesOf } from "@/names";
import { capitalized, injectWords } from "@/games";

export default {
  name: "VoteHistory",
  inject: injectWords,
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
    capitalized,
    names(ids) {
      return joinNames(namesOf(this.players, ids));
    }
  }
};
</script>
