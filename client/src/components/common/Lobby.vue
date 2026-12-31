<template>
  <GameScreen>
    <section class="flex flex-1 flex-col gap-4">
      <StepHeading
        :title="words.name"
        :lines="lines"
      />
      <AppCard class="text-center">
        <p class="text-sm text-muted">Game code</p>
        <p class="mb-3 text-4xl font-semibold tracking-widest select-all">{{room.id}}</p>
        <div class="grid grid-cols-2 gap-3">
          <AppButton variant="quiet" @click="qrOpen = true">QR code</AppButton>
          <ShareButton :text="`Join my game of ${words.name}. Game code: ${room.id}`" />
        </div>
        <BottomSheet title="Join the game" :open="qrOpen" @close="qrOpen = false">
          <div class="mx-auto max-w-72"><QrCode :text="link" /></div>
          <p class="mt-4 text-3xl font-semibold tracking-widest">{{room.id}}</p>
          <p class="mt-2 text-muted">Scan this with your phone's camera to join.</p>
        </BottomSheet>
      </AppCard>
      <PlayerGrid
        :players="players"
        showReady
        :selectable="isRoomOwner"
        :fixedId="playerId"
        :selectedIds="[selectedId]"
        @toggle="id => (selectedId = id == selectedId ? null : id)"
      />
      <AppButton v-if="selectedPlayer" variant="danger" @click="remove">Remove {{selectedPlayer.name}} from the lobby</AppButton>
      <p v-else-if="isRoomOwner && players.length > 1" class="text-center text-sm text-muted">Tap a player to remove them.</p>

      <AppCard v-if="isRoomOwner && Object.keys(family).length > 1" title="Game">
        <div class="grid grid-cols-2 gap-3">
          <button
            v-for="(game, type) in family"
            :key="type"
            type="button"
            :aria-pressed="type == room.game.type"
            :class="['flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg border p-2', (type == room.game.type ? 'border-gold bg-raised' : 'border-line text-muted')]"
            @click="type != room.game.type && $emit('game-changed', type)"
          >
            <GameIcon :name="game.goodIcon" />
            {{game.name}}
          </button>
        </div>
      </AppCard>

      <AppCard title="How it works">
        <p class="mb-3 font-semibold">{{words.name}} is a game of trust and deception. Talking is how you play it.</p>
        <p v-if="basis" class="mb-3">It is {{basis.name}} with special roles, so some of you know more than others.</p>
        <ul class="mb-3 grid list-disc gap-2 pl-5 marker:text-gold">
          <li v-for="point in words.points" :key="point">{{point}}</li>
          <li>Discuss everything: ask, accuse, defend. You may lie about your role, but never show your screen.</li>
        </ul>
        <p class="text-sm text-muted">You get your secret role next. Every step is explained as you go.</p>
      </AppCard>

      <AppCard v-if="isRoomOwner" :title="isAvalon ? 'Roles' : 'Settings'">
        <div class="grid gap-2">
          <component
            :is="option.toggle ? 'button' : 'div'"
            v-for="option in shownOptions"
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
import PlayerGrid from "@/components/common/PlayerGrid.vue";
import QrCode from "@/components/common/QrCode.vue";
import ReadyButton from "@/components/common/ReadyButton.vue";
import ShareButton from "@/components/common/ShareButton.vue";
import AppButton from "@/components/ui/AppButton.vue";
import AppCard from "@/components/ui/AppCard.vue";
import BottomSheet from "@/components/ui/BottomSheet.vue";
import GameIcon from "@/components/ui/GameIcon.vue";
import GameScreen from "@/components/ui/GameScreen.vue";
import StepHeading from "@/components/ui/StepHeading.vue";
import { joinNames } from "@/names";
import { GAMES, familyOf, injectWords } from "@/games";

const GOOD = { icon: "chalice", color: "bg-good" };
const EVIL = { icon: "dagger", color: "bg-evil" };

export default {
  emits: ["game-changed", "morgana-enabled", "oberon-enabled", "percival-enabled", "player-not-ready", "player-ready", "player-removed", "quest-log-enabled"],
  name: "Lobby",
  inject: injectWords,
  components: { ActionBar, AppButton, AppCard, BottomSheet, GameIcon, GameScreen, PlayerGrid, QrCode, ReadyButton, ShareButton, StepHeading },
  props: {
    minPlayers: Number,
    playerId: String,
    room: Object,
    players: Array,
    isPlayerReady: Boolean
  },
  data() {
    return {
      link: window.location.href,
      qrOpen: false,
      selectedId: null // a player the owner may want to remove
    };
  },
  methods: {
    remove() {
      this.$emit("player-removed", this.selectedId);
      this.selectedId = null;
    }
  },
  computed: {
    selectedPlayer() {
      return this.isRoomOwner ? this.players.find(p => p.id == this.selectedId) : undefined;
    },
    lines() {
      const needed = this.playersStillNeeded;
      const absent = this.players.filter(p => p.absent).map(p => p.name);
      const lines = [];
      if (needed > 0) {
        lines.push(`We are still waiting for ${needed} more ${needed == 1 ? "player" : "players"} to join the lobby.`);
      }
      if (absent.length > 0) {
        lines.push(`Waiting for ${joinNames(absent)} to reconnect.`);
      }
      return lines.length > 0 ? lines : ["The game will begin when all players are ready."];
    },
    family() {
      return familyOf(this.room.game.type);
    },
    basis() {
      return GAMES[this.words.basedOn];
    },
    isAvalon() {
      return this.room.game.type != "resistance";
    },
    shownOptions() {
      return this.options.filter(o => this.isAvalon || o.toggle == "quest-log-enabled");
    },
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
          disabled: !morganaEnabled && oberonEnabled && small
        },
        {
          name: "Oberon",
          description: "Evil, but unknown to the other Evil players",
          ...EVIL,
          toggle: "oberon-enabled",
          enabled: oberonEnabled,
          disabled: !oberonEnabled && morganaEnabled && small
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
