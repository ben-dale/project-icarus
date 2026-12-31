<template>
  <SampleFrame>
    <div class="text-center">
      <h1 class="font-title text-2xl text-gold">Ben's team</h1>
      <p class="mt-1 text-muted">Do you approve? Everyone will see your vote. A tie rejects the team.</p>
    </div>
    <div class="grid grid-cols-3 gap-2">
      <PlayerToken v-for="name in ['Ben', 'Sam', 'Rodney']" :key="name" :name="name" :leader="name == 'Ben'" />
    </div>
    <div class="mt-auto grid grid-cols-2 gap-3">
      <ChoiceCard icon="shield" label="Approve" :selected="vote == 'APPROVE'" @click="vote = 'APPROVE'" />
      <ChoiceCard icon="broken-shield" label="Reject" :selected="vote == 'REJECT'" @click="vote = 'REJECT'" />
    </div>
    <template #action>
      <p class="text-sm">{{vote ? 'Waiting for Adam and Eve. You can still change your vote.' : 'Tap Approve or Reject to vote.'}}</p>
    </template>
  </SampleFrame>
</template>

<script>
import ChoiceCard from "@/components/ui/ChoiceCard.vue";
import PlayerToken from "@/components/ui/PlayerToken.vue";
import SampleFrame from "./SampleFrame.vue";

export default {
  name: "VoteScreen",
  components: { ChoiceCard, PlayerToken, SampleFrame },
  data() {
    return { vote: "" };
  }
};
</script>
