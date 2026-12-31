<template>
  <GameScreen>
    <template #top><QuestTrack :quests="quests" :currentId="3" :disagreements="2" /></template>
    <slot />
    <template #left>
      <HoldRole>
        <AppCard title="You are Merlin">
          <p v-for="line in lines" :key="line" class="mb-3">{{line}}</p>
          <h3 class="mb-2 text-center text-sm text-muted">Evil players</h3>
          <div class="grid grid-cols-3">
            <PlayerToken v-for="name in ['Adam', 'Eve', 'Finn']" :key="name" :name="name" />
          </div>
        </AppCard>
      </HoldRole>
    </template>
    <template #action><slot name="action" /></template>
    <template #right>
      <button
        type="button"
        class="flex min-h-12 w-full flex-col items-center justify-center text-xs text-muted"
        @click="historyOpen = true"
      >
        <GameIcon name="scroll" class="text-gold" />
        History
      </button>
      <BottomSheet title="Vote history" :open="historyOpen" @close="historyOpen = false">
        <div class="border-t border-line py-3">
          <p class="font-semibold">Quest 3: rejected</p>
          <p>Sam proposed Sam, Eve and Finn</p>
          <p class="text-muted">Approved: Sam, Eve and Finn</p>
          <p class="text-muted">Rejected: Ben, Adam, Rodney and Charlott</p>
        </div>
        <div class="border-t border-line py-3">
          <p class="font-semibold">Quest 2: accepted</p>
          <p>Ben proposed Ben, Adam and Rodney</p>
          <p class="text-muted">Approved: everyone</p>
          <p class="text-muted">Rejected: nobody</p>
        </div>
      </BottomSheet>
    </template>
  </GameScreen>
</template>

<script>
import { roleLines } from "@/roles";
import AppCard from "@/components/ui/AppCard.vue";
import BottomSheet from "@/components/ui/BottomSheet.vue";
import GameIcon from "@/components/ui/GameIcon.vue";
import GameScreen from "@/components/ui/GameScreen.vue";
import HoldRole from "@/components/ui/HoldRole.vue";
import PlayerToken from "@/components/ui/PlayerToken.vue";
import QuestTrack from "@/components/ui/QuestTrack.vue";
import { quests } from "./sample";

export default {
  name: "SampleFrame",
  components: { AppCard, BottomSheet, GameIcon, GameScreen, HoldRole, PlayerToken, QuestTrack },
  data() {
    return { quests, historyOpen: false, lines: roleLines("MERLIN", {}) };
  }
};
</script>
