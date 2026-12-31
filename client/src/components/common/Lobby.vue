<template>
  <GameScreen>
    <section class="flex flex-1 flex-col gap-4">
      <StepHeading
        title="Lobby"
        :lines="[
          playersStillNeeded > 0
            ? `We are still waiting for ${playersStillNeeded} more ${playersStillNeeded == 1 ? 'player' : 'players'} to join the lobby.`
            : 'The game will begin when all players are ready.'
        ]"
      />
      <AppCard class="text-center">
        <p class="text-sm text-muted">Game code</p>
        <p class="mb-3 text-4xl font-semibold tracking-widest select-all">{{room.id}}</p>
        <CopyLinkButton label="Share link" />
      </AppCard>
      <PlayerGrid :players="players" showReady />

      <AppCard title="How it works">
        <p class="mb-3 font-semibold">Avalon is a game of trust and deception. Talking is how you play it.</p>
        <ul class="mb-3 grid list-disc gap-2 pl-5 marker:text-gold">
          <li>Most of you are Good. A few are secretly Evil.</li>
          <li>Good needs three successful quests. Evil tries to sabotage them without being caught.</li>
          <li>Discuss everything: ask, accuse, defend. You may lie about your role, but never show your screen.</li>
        </ul>
        <p class="text-sm text-muted">You get your secret role next. Every step is explained as you go.</p>
      </AppCard>

      <AppCard v-if="isRoomOwner" title="Roles">
        <div class="grid gap-2">
          <component
            :is="option.toggle ? 'button' : 'div'"
            v-for="option in options"
            :key="option.name"
            :type="option.toggle ? 'button' : undefined"
            :aria-pressed="option.toggle ? option.enabled : undefined"
            :disabled="option.disabled"
            :class="['flex w-full items-center gap-3 rounded-lg border p-3 text-left disabled:opacity-50', (option.toggle && option.enabled ? 'border-gold bg-raised' : 'border-line')]"
            @click="option.toggle && $emit(option.toggle, !option.enabled)"
          >
            <span :class="['grid size-9 shrink-0 place-items-center rounded-full', option.color]">
              <GameIcon :name="option.icon" class="size-5!" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block font-semibold">{{option.name}}</span>
              <span class="block text-sm text-muted">{{option.description}}</span>
            </span>
            <span v-if="!option.toggle" class="text-xs text-muted">Always</span>
            <span
              v-else
              :class="['grid size-6 shrink-0 place-items-center rounded-full border', (option.enabled ? 'border-gold bg-gold text-ink' : 'border-line')]"
            ><GameIcon v-if="option.enabled" name="check" class="size-4!" /></span>
          </component>
        </div>
      </AppCard>

      <ActionBar>
        <ReadyButton :isPlayerReady="isPlayerReady" @player-ready="$emit('player-ready')" @player-not-ready="$emit('player-not-ready')" />
      </ActionBar>
    </section>
  </GameScreen>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";
import CopyLinkButton from "@/components/common/CopyLinkButton.vue";
import PlayerGrid from "@/components/common/PlayerGrid.vue";
import ReadyButton from "@/components/common/ReadyButton.vue";
import AppCard from "@/components/ui/AppCard.vue";
import GameIcon from "@/components/ui/GameIcon.vue";
import GameScreen from "@/components/ui/GameScreen.vue";
import StepHeading from "@/components/ui/StepHeading.vue";

const GOOD = { icon: "chalice", color: "bg-good" };
const EVIL = { icon: "dagger", color: "bg-evil" };

export default {
  emits: ["morgana-enabled", "oberon-enabled", "percival-enabled", "player-not-ready", "player-ready", "quest-log-enabled"],
  name: "Lobby",
  components: { ActionBar, AppCard, CopyLinkButton, GameIcon, GameScreen, PlayerGrid, ReadyButton, StepHeading },
  props: {
    minPlayers: Number,
    playerId: String,
    room: Object,
    players: Array,
    isPlayerReady: Boolean
  },
  computed: {
    isRoomOwner() {
      return this.playerId == this.room.ownerId;
    },
    playersStillNeeded() {
      return Math.max(0, this.minPlayers - this.players.length);
    },
    // What the owner can choose. Small games have no room for both Morgana and
    // Oberon.
    options() {
      const { percivalEnabled, morganaEnabled, oberonEnabled, questLogEnabled } = this.room.game.settings;
      const small = this.players.length < 7;
      return [
        { name: "Merlin", description: "Knows who is Evil", ...GOOD },
        { name: "Assassin", description: "Can win for Evil by identifying Merlin", ...EVIL },
        {
          name: "Percival",
          description: morganaEnabled ? "Sees Merlin and Morgana, but not which is which" : "Knows who Merlin is",
          ...GOOD,
          toggle: "percival-enabled",
          enabled: percivalEnabled
        },
        {
          name: "Morgana",
          description: "Appears as Merlin to Percival",
          ...EVIL,
          toggle: "morgana-enabled",
          enabled: morganaEnabled,
          disabled: oberonEnabled && small
        },
        {
          name: "Oberon",
          description: "Evil, but unknown to the other Evil players",
          ...EVIL,
          toggle: "oberon-enabled",
          enabled: oberonEnabled,
          disabled: morganaEnabled && small
        },
        {
          name: "Vote history",
          description: "Show who proposed and approved every team",
          icon: "scroll",
          color: "bg-raised",
          toggle: "quest-log-enabled",
          enabled: questLogEnabled
        }
      ];
    }
  }
};
</script>
