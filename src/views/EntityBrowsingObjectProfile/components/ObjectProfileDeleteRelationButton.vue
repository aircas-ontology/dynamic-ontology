<template>
  <el-button type="danger" link :disabled="!canDelete" :loading="status === 'submitting'" @click="deleteEntityRelation">删除</el-button>
</template>

<script setup lang="ts">
import { watch } from "vue";
import { ElMessage } from "element-plus";
import type { DeleteEntityRelationParams } from "@/types";
import { useDeleteEntityRelation } from "../composables/useDeleteEntityRelation";

const props = defineProps<{ params?: DeleteEntityRelationParams; identityKey: string }>();
const emit = defineEmits<{ success: [] }>();
const { status, error, canDelete, deleteEntityRelation } = useDeleteEntityRelation(
  () => props.params,
  () => props.identityKey,
  () => {
    ElMessage.success("删除实体关系成功");
    emit("success");
  },
);
watch(error, (message) => {
  if (message) ElMessage.error(message);
});
</script>
