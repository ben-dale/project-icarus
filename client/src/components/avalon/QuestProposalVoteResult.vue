<template>
  <section class="flex flex-1 flex-col gap-4">
    <StepHeading
      :title="'Team ' + (proposalAccepted ? 'accepted' : 'rejected')"
      :lines="['Proposed team: ' + joinNames(names)]"
    />
    <div class="grid grid-cols-2 gap-3">
      <div v-for="side in sides" :key="side.vote" class="rounded-xl border border-line bg-surface p-3 text-center">
        <h2 class="mb-3 flex items-center justify-center gap-2 font-semibold">
          <GameIcon :name="side.icon" class="text-gold" />{{side.title}}
        </h2>
        <ul class="grid gap-2">
          <li v-for="player in side.players" :key="player.id" class="turn-over rounded-lg bg-raised py-2">{{player.name}}</li>
        </ul>
      </div>
    </div>
    <ActionBar :label="canContinue ? 'Continue' : ''" :text="waitingText" @action="$emit('player-ready')" />
  </section>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";
import GameIcon from "@/components/ui/GameIcon.vue";
import StepHeading from "@/components/ui/StepHeading.vue";
import { joinNames } from "@/names";

export default {
  emits: ["player-ready"],
  name: "QuestProposalVoteResult",
  components: { ActionBar, GameIcon, StepHeading },
  props: {
    names: Array,
    players: Array,
    proposalAccepted: Boolean,
    canContinue: Boolean,
    waitingText: String
  },
  computed: {
    sides() {
      return [
        { vote: "APPROVE", title: "Approve", icon: "shield" },
        { vote: "REJECT", title: "Reject", icon: "broken-shield" }
      ].map(side => ({ ...side, players: this.players.filter(p => p.vote == side.vote) }));
    }
  },
  methods: { joinNames }
};
</script>
