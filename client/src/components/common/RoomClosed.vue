<template>
  <div class="col-12">
    <div class="card bg-dark border border-primary">
      <div class="card-body text-light py-5">
        <div class="card-text text-center">{{message}}</div>
      </div>
    </div>
  </div>
</template>
<script>
export default {
  name: "RoomClosed",
  props: {
    message: {
      type: String,
      default: "The game has started and can no longer be joined."
    }
  }
};
</script>
