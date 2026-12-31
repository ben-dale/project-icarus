<template>
  <SampleFrame>
    <div class="text-center">
      <h1 class="font-title text-2xl text-gold">You are on Quest 3</h1>
      <p class="mt-1 text-muted">Nobody will know what you chose.</p>
    </div>
    <div class="grid grid-cols-3 gap-2">
      <PlayerToken v-for="name in ['Ben', 'Sam', 'Rodney']" :key="name" :name="name" :acted="name == 'Sam'" />
    </div>
    <div class="mt-auto grid grid-cols-2 gap-3">
      <ChoiceCard icon="chalice" label="Succeed" :selected="choice == 'SUCCEED'" @click="choose('SUCCEED')" />
      <ChoiceCard icon="dagger" label="Sabotage" :selected="choice == 'SABOTAGE'" @click="choose('SABOTAGE')" />
    </div>
    <p class="min-h-6 text-center text-sm" role="status">{{note}}</p>
    <template #action>
      <AppButton :disabled="choice == ''">Confirm</AppButton>
    </template>
  </SampleFrame>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";
import ChoiceCard from "@/components/ui/ChoiceCard.vue";
import PlayerToken from "@/components/ui/PlayerToken.vue";
import SampleFrame from "./SampleFrame.vue";

// Must look the same for Good and Evil until someone Good taps Sabotage.
export default {
  name: "QuestScreen",
  components: { AppButton, ChoiceCard, PlayerToken, SampleFrame },
  props: {
    isEvil: Boolean
  },
  data() {
    return { choice: "", note: "" };
  },
  methods: {
    choose(choice) {
      const allowed = choice == "SUCCEED" || this.isEvil;
      this.note = allowed ? "" : "Good players can only choose Succeed.";
      if (allowed) {
        this.choice = choice;
      }
    }
  }
};
</script>
