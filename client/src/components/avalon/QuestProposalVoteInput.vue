<template>
  <section class="flex flex-1 flex-col gap-4">
    <StepHeading title="Vote on the team" :lines="[`${organiser} proposed this team. Discuss it before you vote.`]" />
    <PlayerGrid :players="team" :leaderId="leaderId" />
    <div class="grid gap-2 text-center text-sm text-muted">
      <p>Everyone will see your vote. A tie rejects the team.</p>
      <p v-if="disagreements == 4" class="text-base font-bold text-ivory">If this team is rejected, {{words.evilWins}}.</p>
      <p v-else>{{capitalized(words.evilWins)}} if five teams in a row are rejected.</p>
    </div>
    <div class="mt-auto grid grid-cols-2 gap-3">
      <ChoiceCard icon="shield" label="Approve" :selected="vote == 'APPROVE'" @click="$emit('player-approve-proposal', true)" />
      <ChoiceCard icon="broken-shield" label="Reject" :selected="vote == 'REJECT'" @click="$emit('player-approve-proposal', false)" />
    </div>
    <ActionBar :text="vote ? waitingText + ' You can change your vote until then.' : 'Tap Approve or Reject to vote.'" />
  </section>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";
import PlayerGrid from "@/components/common/PlayerGrid.vue";
import ChoiceCard from "@/components/ui/ChoiceCard.vue";
import StepHeading from "@/components/ui/StepHeading.vue";
import { capitalized, injectWords } from "@/games";

export default {
  emits: ["player-approve-proposal"],
  name: "QuestProposalVoteInput",
  inject: injectWords,
  components: { ActionBar, ChoiceCard, PlayerGrid, StepHeading },
  props: {
    organiser: String,
    leaderId: String,
    team: Array,
    disagreements: Number,
    vote: String,
    waitingText: String
  },
  methods: { capitalized }
};
</script>
