<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[env(safe-area-inset-top)] pb-[calc(1rem+env(safe-area-inset-bottom))]">
    <Title />
    <GameOption
      name="The Resistance: Avalon"
      description="Avalon pits the forces of Good and Evil in a battle to control the future of civilization."
      :minPlayers="5"
      :maxPlayers="10"
      :teams="2"
      @play="initAvalon"
    />
    <p v-if="failed" class="mt-4 text-center" role="alert">Too many games were created from your network. Please try again in an hour.</p>
    <p class="mt-auto pt-10 text-center text-xs text-muted">
      Icons from <a class="underline" href="https://game-icons.net">game-icons.net</a>,
      <a class="underline" href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>
    </p>
  </main>
</template>

<script>
import GameOption from "@/components/index/GameOption.vue";
import Title from "@/components/index/Title.vue";
import { socket } from "@/socket";

export default {
  name: "Home",
  components: {
    GameOption,
    Title
  },
  data() {
    return { failed: false };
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
    showFailure() {
      this.failed = true;
    },
    openRoom(roomId) {
      this.$router.replace({ name: "AvalonGame", params: { roomId } });
    }
  }
};
</script>
