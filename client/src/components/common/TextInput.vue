<template>
  <div class="flex gap-2">
    <input
      v-model="name"
      type="text"
      :class="['min-h-12 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-base text-ivory placeholder:text-muted', { 'tracking-widest uppercase placeholder:tracking-normal placeholder:normal-case': code }]"
      :autocapitalize="code ? 'characters' : undefined"
      :placeholder="placeholder"
      :aria-label="placeholder"
      autocomplete="off"
      enterkeyhint="go"
      :maxlength="length"
      @keydown.enter="submit"
    />
    <div class="w-28"><AppButton @click="submit">{{buttonText}}</AppButton></div>
  </div>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";

export default {
  emits: ["submit"],
  name: "TextInput",
  components: { AppButton },
  props: {
    buttonText: String,
    placeholder: String,
    code: Boolean, // shown in capitals
    length: {
      type: Number,
      default: 20
    }
  },
  data: function() {
    return {
      name: ""
    };
  },
  methods: {
    submit: function() {
      this.$emit("submit", this.name);
    }
  }
};
</script>
