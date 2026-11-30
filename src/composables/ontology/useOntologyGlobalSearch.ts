import { ref } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";

import { postOntologyGlobalSearchInterface } from "@/apis";
import type { OntologyGlobalSearchItem, OntologyGlobalSearchTypeCode } from "@/types";
import {
  resolveOntologyGlobalSearchInstanceRoute,
  resolveOntologyGlobalSearchObjectRoute,
  resolveOntologyGlobalSearchPropertyRoute,
  resolveOntologyGlobalSearchRoute,
} from "@/utils/ontologyGlobalSearchRoute";

export type OntologyGlobalSearchStatus = "idle" | "loading" | "success" | "empty" | "error";

/**
 * @description 全局检索工作区：关键词检索、类型筛选、结果状态与空间/对象/关系分组/属性跳转。
 * @returns 检索状态与操作方法。
 */
export function useOntologyGlobalSearch() {
  const router = useRouter();
  const keyword = ref("");
  const searchType = ref<OntologyGlobalSearchTypeCode | "">("");
  const results = ref<OntologyGlobalSearchItem[]>([]);
  const status = ref<OntologyGlobalSearchStatus>("idle");
  const errorMessage = ref("");
  let requestSerial = 0;

  /**
   * @description 按当前关键词与检索类型发起全局检索；空关键词则清空结果。
   * @param sizs 可选返回条数上限。
   */
  async function searchOntologyGlobal(sizs?: number): Promise<void> {
    const trimmed = keyword.value.trim();
    if (!trimmed) {
      results.value = [];
      status.value = "idle";
      errorMessage.value = "";
      return;
    }

    const serial = ++requestSerial;
    status.value = "loading";
    errorMessage.value = "";

    try {
      const response = await postOntologyGlobalSearchInterface({
        keyword: trimmed,
        ...(searchType.value !== "" ? { searchType: searchType.value } : {}),
        ...(sizs !== undefined ? { sizs } : {}),
      });
      if (serial !== requestSerial) {
        return;
      }
      if (response.code !== 200) {
        results.value = [];
        status.value = "error";
        errorMessage.value = response.message.trim() || "检索失败，请稍后重试。";
        return;
      }
      const list = Array.isArray(response.data) ? response.data : [];
      results.value = list;
      status.value = list.length ? "success" : "empty";
    } catch (cause: unknown) {
      if (serial !== requestSerial) {
        return;
      }
      results.value = [];
      status.value = "error";
      errorMessage.value = cause instanceof Error && cause.message.trim() ? cause.message : "检索失败，请稍后重试。";
    }
  }

  /**
   * @description 清空关键词、检索类型与结果。
   */
  function clearOntologyGlobalSearch(): void {
    requestSerial += 1;
    keyword.value = "";
    searchType.value = "";
    results.value = [];
    status.value = "idle";
    errorMessage.value = "";
  }

  /**
   * @description 点击结果项：按类型直接拼路由跳转（对象/属性/实例不再预查 meta）。
   * @param item 检索结果。
   * @returns 是否已发起跳转。
   */
  async function openOntologyGlobalSearchItem(item: OntologyGlobalSearchItem): Promise<boolean> {
    const location =
      item.type === "对象"
        ? resolveOntologyGlobalSearchObjectRoute(item)
        : item.type === "属性"
          ? resolveOntologyGlobalSearchPropertyRoute(item)
          : item.type === "实例"
            ? resolveOntologyGlobalSearchInstanceRoute(item)
            : resolveOntologyGlobalSearchRoute(item);
    if (!location) {
      ElMessage.info("该类型暂不支持跳转");
      return false;
    }
    await router.push(location);
    return true;
  }

  return {
    keyword,
    searchType,
    results,
    status,
    errorMessage,
    searchOntologyGlobal,
    clearOntologyGlobalSearch,
    openOntologyGlobalSearchItem,
  };
}
