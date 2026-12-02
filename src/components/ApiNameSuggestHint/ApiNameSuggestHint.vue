<template>
  <p v-if="visible" class="api-name-suggest-hint">
    <template v-if="interactive && apiName">
      <span class="api-name-suggest-hint__label">建议：</span>
      <button type="button" class="api-name-suggest-hint__value" :title="`填入 ${apiName}`" @click="emit('apply', apiName)">
        {{ apiName }}
      </button>
    </template>
    <span v-if="truncated" class="api-name-suggest-hint__truncated">已按 63 字符截断，建议缩短或改写</span>
  </p>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /** 建议的 apiName；交互模式下为空时不渲染建议按钮。 */
    apiName: string;
    /** 是否因超长被截断。 */
    truncated?: boolean;
    /** 为 false 时不展示可点选建议（新建已自动填入），仅在 truncated 时提示。默认 true。 */
    interactive?: boolean;
  }>(),
  {
    truncated: false,
    interactive: true,
  },
);

const emit = defineEmits<{
  /** 用户点击建议值，请求填入 apiName。 */
  apply: [apiName: string];
}>();

const visible = computed(() => (props.interactive && Boolean(props.apiName)) || props.truncated);
</script>

<style scoped lang="scss">
.api-name-suggest-hint {
  margin: 4px 0 0;
  line-height: 1.5;
  font-size: 12px;
  color: var(--aircas-color-text-secondary);
}

.api-name-suggest-hint__label {
  margin-right: 4px;
}

.api-name-suggest-hint__value {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--aircas-color-primary);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.api-name-suggest-hint__value:hover {
  color: var(--aircas-color-hover);
}

.api-name-suggest-hint__value:focus-visible {
  outline: 2px solid var(--aircas-color-primary);
  outline-offset: 2px;
}

.api-name-suggest-hint__truncated {
  color: var(--aircas-color-warning, var(--aircas-color-text-secondary));
}

.api-name-suggest-hint__value + .api-name-suggest-hint__truncated {
  margin-left: 8px;
}
</style>
