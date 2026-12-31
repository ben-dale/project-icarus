<template>
  <div id="app">
    <nav class="navbar bg-primary" data-bs-theme="dark">
      <a class="navbar-brand" href="/">Project Icarus</a>
    </nav>
    <router-view />
  </div>
</template>

<style>
.mobile-bottom-page-padding {
  padding-bottom: 200px;
}
</style>
<style lang="scss">
/* change the colors */
// TODO potentially move this into each game vue file to override colours for each game?
$danger: #cf3727;
$success: #13a382;
$warning: #e49311;
$info: #1492d6;
$secondary: #bac2c8;

$primary: #424347;
$dark: #282829;
$body-bg: #282829;

// Sizes and colours the design was made with, where Bootstrap 5 differs.
$color-contrast-dark: #212529;
$min-contrast-ratio: 3; // white text on the green and blue buttons
$enable-rfs: false;
$link-decoration: none;
$link-hover-decoration: underline;
$grid-gutter-width: 30px;
$container-max-widths: (sm: 540px, md: 720px, lg: 960px, xl: 1140px);
$border-radius: .25rem;
$hr-opacity: 1;
$navbar-padding-x: 1rem;
$card-spacer-y: 1.25rem;
$card-spacer-x: 1.25rem;
$card-title-spacer-y: .75rem;
$card-cap-padding-y: .75rem;
$card-border-color: rgba(#000, .125);
$table-cell-padding-y-sm: .3rem;
$table-cell-padding-x-sm: .3rem;
$input-bg: #fff;
$input-color: #495057;
$input-border-color: #ced4da;
$input-placeholder-color: #6c757d;
@import "bootstrap/scss/bootstrap";

.card {
  color: inherit;
}
</style>
