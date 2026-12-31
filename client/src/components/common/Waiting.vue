<template>
  <div class="col-12">
    <div class="card bg-primary text-light">
      <div class="card-body py-3 bg-dark text-center">
        <p v-for="(line, index) in lines" :key="index" class="card-text">{{line}}</p>
      </div>
      <ActionBar :text="waitingText" />
    </div>
  </div>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";

export default {
  name: "Waiting",
  components: { ActionBar },
  props: {
    lines: Array,
    waitingText: String
  }
};
</script>
