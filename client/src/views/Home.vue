<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[env(safe-area-inset-top)] pb-[calc(1rem+env(safe-area-inset-bottom))]">
    <Title />
    <AppCard title="Join a game" class="mb-4">
      <TextInput buttonText="Join" placeholder="Game code" :length="6" code @submit="joinRoom" />
    </AppCard>
    <GameOption
      v-for="{ type, game, variants } in games"
      :key="type"
      class="mb-4"
      :name="game.name"
      :description="game.description"
      :variants="variants"
      :minPlayers="5"
      :maxPlayers="10"
      :teams="2"
      @play="variant => createRoom(variant || type)"
    />
    <p v-if="failed" class="mb-4 text-center" role="alert">Too many games were created from your network. Please try again in an hour.</p>
    <div class="mb-6 grid min-h-32 place-items-center rounded-xl border border-dashed border-line p-4 text-center text-muted">
      More games coming soon!
    </div>
    <button type="button" class="mx-auto mt-auto min-h-11 px-4 text-sm text-muted underline" @click="creditsOpen = true">Credits</button>
    <BottomSheet title="Credits" :open="creditsOpen" @close="creditsOpen = false">
      <p class="mb-3">Created by <a class="text-gold underline" href="https://ben-dale.co.uk">Ben Dale</a></p>
      <p>
        Icons from <a class="text-gold underline" href="https://game-icons.net">game-icons.net</a>,
        <a class="text-gold underline" href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>
      </p>
    </BottomSheet>
  </main>
</template>

<script>
import GameOption from "@/components/index/GameOption.vue";
import Title from "@/components/index/Title.vue";
import TextInput from "@/components/common/TextInput.vue";
import AppCard from "@/components/ui/AppCard.vue";
import BottomSheet from "@/components/ui/BottomSheet.vue";
import { socket } from "@/socket";
import { GAMES, familyOf } from "@/games";

export default {
  name: "Home",
  components: {
    AppCard,
    BottomSheet,
    GameOption,
    TextInput,
    Title
  },
  data() {
    return { failed: false, creditsOpen: false };
  },
  computed: {
    games() {
      return Object.entries(GAMES).filter(([, game]) => !game.basedOn).map(([type, game]) => ({
        type,
        game,
        variants: Object.entries(familyOf(type)).filter(([key]) => key != type).map(([key, { name, description }]) => ({ type: key, name, description }))
      }));
    }
  },
  created() {
    socket.on("room-created", this.openRoom);
    socket.on("create-failed", this.showFailure);
  },
  beforeUnmount() {
    socket.off("room-created", this.openRoom);
    socket.off("create-failed", this.showFailure);
  },
  methods: {
    createRoom(type) {
      socket.connect();
      socket.emit("create-room", { type });
    },
    joinRoom(code) {
      const roomId = code.replace(/\W/g, "").toUpperCase();
      if (roomId) {
        this.$router.push({ name: "GameRoom", params: { roomId } });
      }
    },
    showFailure() {
      this.failed = true;
    },
    openRoom(roomId) {
      this.$router.replace({ name: "GameRoom", params: { roomId } });
    }
  }
};
</script>
