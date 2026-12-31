<template>
  <component :is="screens[page].component" v-if="screens[page]" v-bind="screens[page].props" />
  <a
    v-if="screens[page]"
    href="#"
    class="fixed top-1/2 right-0 z-20 rounded-l-lg bg-raised px-2 py-3 text-xs text-muted [writing-mode:vertical-rl]"
  >Samples</a>

  <div v-else class="mx-auto max-w-md px-4 py-8">
    <div class="mb-8 text-center">
      <GameIcon name="table" class="size-24! text-gold" />
      <h1 class="mt-2 font-title text-3xl text-gold">Project Icarus</h1>
      <p class="mt-1 text-muted">Design samples</p>
    </div>

    <AppCard title="Full screens" class="mb-6">
      <a
        v-for="(screen, key) in screens"
        :key="key"
        :href="'#' + key"
        class="mb-2 block rounded-lg border border-line bg-raised p-3 text-center"
      >{{screen.title}}</a>
    </AppCard>

    <AppCard title="Buttons" class="mb-6">
      <div class="grid gap-3">
        <AppButton>Main action</AppButton>
        <AppButton disabled>Not possible yet</AppButton>
        <AppButton variant="quiet">Other action</AppButton>
        <AppButton variant="danger">End this game for everyone?</AppButton>
        <AppButton variant="quiet" @click="sheetOpen = true">Open a sheet</AppButton>
      </div>
    </AppCard>

    <AppCard title="Players" class="mb-6">
      <div class="grid grid-cols-3 gap-y-4">
        <PlayerToken name="Ben" />
        <PlayerToken name="Leader" leader />
        <PlayerToken name="Done" acted />
        <PlayerToken name="Missing" absent />
        <PlayerToken name="Tappable" selectable />
        <PlayerToken name="Selected" selectable selected />
      </div>
    </AppCard>

    <AppCard title="Quests" class="mb-6">
      <QuestTrack :quests="quests" :currentId="3" :disagreements="2" />
    </AppCard>

    <AppCard title="Results" class="mb-6">
      <div class="grid gap-3 text-center font-title text-lg">
        <p class="flex items-center justify-center gap-2 rounded-lg bg-good p-3"><GameIcon name="chalice" /> Quest succeeded</p>
        <p class="flex items-center justify-center gap-2 rounded-lg bg-evil p-3"><GameIcon name="dagger" /> Quest failed</p>
      </div>
    </AppCard>

    <p class="text-center text-xs text-muted">Icons: game-icons.net, CC BY 3.0</p>
    <BottomSheet title="A sheet" :open="sheetOpen" @close="sheetOpen = false">
      <p>Vote history and missing players open like this. Tap outside to close.</p>
    </BottomSheet>
  </div>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";
import AppCard from "@/components/ui/AppCard.vue";
import BottomSheet from "@/components/ui/BottomSheet.vue";
import GameIcon from "@/components/ui/GameIcon.vue";
import PlayerToken from "@/components/ui/PlayerToken.vue";
import QuestTrack from "@/components/ui/QuestTrack.vue";
import QuestScreen from "./QuestScreen.vue";
import TeamScreen from "./TeamScreen.vue";
import VoteScreen from "./VoteScreen.vue";
import { quests } from "./sample";

const screens = Object.freeze({
  team: { title: "Choosing a team", component: TeamScreen },
  vote: { title: "Voting on a team", component: VoteScreen },
  good: { title: "On a quest as Good", component: QuestScreen, props: { isEvil: false } },
  evil: { title: "On a quest as Evil", component: QuestScreen, props: { isEvil: true } }
});

export default {
  name: "DesignPage",
  components: { AppButton, AppCard, BottomSheet, GameIcon, PlayerToken, QuestTrack },
  data() {
    return { screens, quests, page: location.hash.slice(1), sheetOpen: false };
  },
  created() {
    addEventListener("hashchange", this.open);
  },
  beforeUnmount() {
    removeEventListener("hashchange", this.open);
  },
  methods: {
    open() {
      this.page = location.hash.slice(1);
      window.scrollTo(0, 0);
    }
  }
};
</script>
