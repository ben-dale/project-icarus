<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[env(safe-area-inset-top)] pb-[calc(1rem+env(safe-area-inset-bottom))]">
    <Title />
    <AppCard title="Join a game" class="mb-4">
      <TextInput buttonText="Join" placeholder="Game code" :length="6" code @submit="joinRoom" />
    </AppCard>
    <GameOption
      name="The Resistance: Avalon"
      description="Avalon pits the forces of Good and Evil in a battle to control the future of civilization."
      :minPlayers="5"
      :maxPlayers="10"
      :teams="2"
      @play="initAvalon"
    />
    <p v-if="failed" class="mt-4 text-center" role="alert">Too many games were created from your network. Please try again in an hour.</p>
    <div class="mt-4 mb-6 grid min-h-32 place-items-center rounded-xl border border-dashed border-line p-4 text-center text-muted">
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
  created() {
    socket.on("avalon-created", this.openRoom);
    socket.on("create-failed", this.showFailure);
  },
  beforeUnmount() {
    socket.off("avalon-created", this.openRoom);
    socket.off("create-failed", this.showFailure);
  },
  methods: {
    initAvalon() {
      socket.connect();
      socket.emit("init-avalon");
    },
    joinRoom(code) {
      const roomId = code.replace(/\W/g, "").toUpperCase();
      if (roomId) {
        this.$router.push({ name: "AvalonGame", params: { roomId } });
      }
    },
    showFailure() {
      this.failed = true;
    },
    openRoom(roomId) {
      this.$router.replace({ name: "AvalonGame", params: { roomId } });
    }
  }
};
</script>
