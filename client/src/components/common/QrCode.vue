<template>
  <svg :viewBox="`0 0 ${size} ${size}`" class="block w-full rounded-lg bg-white" role="img" aria-label="QR code" shape-rendering="crispEdges">
    <path :d="path" fill="#000" />
  </svg>
</template>

<script>
import { encode } from "uqr";

// Always dark on white: many cameras cannot read other colours.
export default {
  name: "QrCode",
  props: {
    text: String
  },
  computed: {
    // The standard asks for an empty border of four squares.
    code() {
      return encode(this.text, { border: 4 });
    },
    size() {
      return this.code.size;
    },
    path() {
      return this.code.data
        .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
        .join("");
    }
  }
};
</script>
