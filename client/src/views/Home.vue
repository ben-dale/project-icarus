<template>
  <div class="container">
    <div class="row mb-5">
      <Title />
    </div>
    <div class="row">
      <div class="col-12 col-lg-6 offset-lg-3 mb-4">
        <GameOption
          name="The Resistance: Avalon"
          description="Avalon pits the forces of Good and Evil in a battle to control the future of civilization."
          :minPlayers="5"
          :maxPlayers="10"
          :teams="2"
          @play="initAvalon"
        />
        <p v-if="failed" class="text-light text-center mt-3">Too many games were created from your network. Please try again in an hour.</p>
      </div>
    </div>
  </div>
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
