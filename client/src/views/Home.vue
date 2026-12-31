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
      </div>
    </div>
    <div class="row">
      <Footer />
    </div>
  </div>
</template>

<script>
import GameOption from "@/components/index/GameOption.vue";
import Footer from "@/components/common/Footer.vue";
import Title from "@/components/index/Title.vue";
import { socket } from "@/socket";

export default {
  name: "Home",
  components: {
    GameOption,
    Footer,
    Title
  },
  created() {
    socket.on("avalon-created", this.openRoom);
  },
  beforeUnmount() {
    socket.off("avalon-created", this.openRoom);
  },
  methods: {
    initAvalon() {
      socket.connect();
      socket.emit("init-avalon");
    },
    openRoom(roomId) {
      this.$router.replace({ name: "AvalonGame", params: { roomId } });
    }
  }
};
</script>
