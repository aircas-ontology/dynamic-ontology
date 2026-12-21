<template>
  <div class="layout-shell" :class="{ 'is-embedded': isEmbedded }">
    <HeaderBar v-if="!isEmbedded" />
    <div class="layout-workspace" :class="{ 'is-expanded': !collapsed, 'is-embedded': isEmbedded }">
      <NavigationMenu v-if="!isEmbedded" v-model:collapsed="collapsed" />
      <section class="layout-content">
        <BreadcrumbBar />
        <main class="layout-page"><router-view /></main>
      </section>
      <AiAssistantDrawer v-if="!isEmbedded" v-model="assistantVisible" />
    </div>
    <OntologyAssistantLauncher v-if="!isEmbedded" />
  </div>
</template>
<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import HeaderBar from "./components/HeaderBar.vue";
import NavigationMenu from "./components/NavigationMenu.vue";
import BreadcrumbBar from "./components/BreadcrumbBar.vue";
import AiAssistantDrawer from "./components/AiAssistantDrawer.vue";
import OntologyAssistantLauncher from "./components/OntologyAssistantLauncher.vue";
const collapsed = ref(true);
/** 侧栏入口已改为嵌入页；抽屉保留但不从导航打开。 */
const assistantVisible = ref(false);
const route = useRoute();
const isEmbedded = computed(() => !!route.query.userName);
</script>
<style scoped lang="scss">
.layout-shell {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  display: grid;
  grid-template-rows: 50px minmax(0, 1fr);
  min-width: 0;
  overflow: hidden;
  background-color: var(--aircas-color-page-background);
}
.layout-shell.is-embedded {
  grid-template-rows: minmax(0, 1fr);
}
.layout-workspace {
  display: grid;
  min-width: 0;
  grid-template-columns: 60px minmax(0, 1fr) auto;
  min-height: 0;
  transition: grid-template-columns 0.2s ease;
}
.layout-workspace.is-expanded {
  grid-template-columns: 200px minmax(0, 1fr) auto;
}
.layout-workspace.is-embedded {
  grid-template-columns: minmax(0, 1fr);
}
.layout-content {
  display: grid;
  min-width: 0;
  min-height: 0;
  grid-template-rows: 30px minmax(0, 1fr);
  overflow: hidden;
  background-color: var(--aircas-color-page-background);
}
.layout-page {
  min-width: 0;
  min-height: 0;
  overflow: auto;
}
</style>
