import { onScopeDispose, ref } from "vue";
import { getOntologyEntitiesInterface } from "@/apis";
import type { GetOntologyEntityRowDetailParams, OntologyLinkOptionRecord } from "@/types";
import { mapObjectProfileEntityRows } from "../utils/mapObjectProfileEntityRows";

type EntityKey = GetOntologyEntityRowDetailParams["entityPrimaryKey"];
interface EntityOption {
  value: EntityKey;
  label: string;
  token: string;
}

/**
 * @description 按关系方向固定当前实体，并分页查询另一对象的实体选项。
 * @param getIdentity 获取当前实体的对象、名称和原始主键。
 * @returns 方向、实体选择、分页状态和查询方法。
 */
export function useRelationEntityOptions(getIdentity: () => { objectId: string; entityName: string; entityPrimaryKey: EntityKey }) {
  const fixedSide = ref<"source" | "target" | "">("");
  const fixedOption = ref<EntityOption>();
  const sourceKey = ref<EntityKey>();
  const targetKey = ref<EntityKey>();
  const entityOptions = ref<EntityOption[]>([]);
  const selectedOption = ref<EntityOption>();
  const status = ref<"idle" | "loading" | "ready" | "empty" | "error">("idle");
  const error = ref("");
  const page = ref(1);
  const total = ref(0);
  const keyword = ref("");
  const pageSize = 20;
  let otherObjectId = "";
  let revision = 0;
  let pending = "";
  let disposed = false;

  /** @description 清除方向、实体选择与分页，并使旧请求失效。 */
  function resetEntityOptions(): void {
    ++revision;
    pending = "";
    otherObjectId = "";
    fixedSide.value = "";
    fixedOption.value = undefined;
    sourceKey.value = undefined;
    targetKey.value = undefined;
    selectedOption.value = undefined;
    entityOptions.value = [];
    status.value = "idle";
    error.value = "";
    page.value = 1;
    total.value = 0;
    keyword.value = "";
  }

  /** @description 查询另一端的指定页，避免重复请求及过期覆盖。 @param nextPage 页码。 @returns 查询结束。 */
  async function fetchEntityOptions(nextPage = page.value): Promise<void> {
    if (disposed || !otherObjectId) return;
    const objectId = otherObjectId;
    const identity = JSON.stringify(getIdentity());
    const requestKey = JSON.stringify([objectId, nextPage, keyword.value]);
    if (pending === requestKey) return;
    pending = requestKey;
    const requestRevision = ++revision;
    page.value = nextPage;
    entityOptions.value = [];
    status.value = "loading";
    error.value = "";
    try {
      const response = await getOntologyEntitiesInterface({ ontologyUniqueIdentifier: objectId, pageNum: nextPage, pageSize, keyword: keyword.value });
      if (disposed || revision !== requestRevision || identity !== JSON.stringify(getIdentity())) return;
      if (response.code !== 200) throw new Error(response.message || "实体列表加载失败");
      if (!response.data || !Array.isArray(response.data.records)) throw new Error("实体列表响应格式错误");
      const rows = mapObjectProfileEntityRows(response.data.records);
      const entries = new Map<string, EntityOption>();
      rows.forEach((row, index) => {
        if (row.entityPrimaryKey === undefined) return;
        const record = response.data.records[index];
        const displayName = typeof record?.displayName === "string" ? record.displayName : "";
        const name = displayName || Object.entries(row.cells).find(([field, value]) => /名称|name$/i.test(field) && value)?.[1] || row.instanceId;
        const token = JSON.stringify(row.entityPrimaryKey);
        entries.set(token, { value: row.entityPrimaryKey, label: name, token });
      });
      entityOptions.value = [...entries.values()];
      total.value = Number.isFinite(response.data.total) ? response.data.total : rows.length;
      status.value = entityOptions.value.length ? "ready" : "empty";
    } catch (cause) {
      if (disposed || revision !== requestRevision || identity !== JSON.stringify(getIdentity())) return;
      status.value = "error";
      error.value = cause instanceof Error ? cause.message : "实体列表加载失败";
    } finally {
      if (revision === requestRevision) pending = "";
    }
  }

  /** @description 切换关系后固定当前端，并加载另一端实体。 @param relation 所选关系，空值表示清空。 @returns 查询结束。 */
  async function selectEntityRelation(relation?: OntologyLinkOptionRecord): Promise<void> {
    resetEntityOptions();
    if (!relation || disposed) return;
    const current = getIdentity();
    if (relation.ontologyUniqueIdentifierFrom === current.objectId) {
      fixedSide.value = "source";
      sourceKey.value = current.entityPrimaryKey;
      otherObjectId = relation.ontologyUniqueIdentifierTo || "";
    } else if (relation.ontologyUniqueIdentifierTo === current.objectId) {
      fixedSide.value = "target";
      targetKey.value = current.entityPrimaryKey;
      otherObjectId = relation.ontologyUniqueIdentifierFrom || "";
    }
    if (!fixedSide.value || !otherObjectId) {
      status.value = "error";
      error.value = "关系端点与当前对象不匹配或缺少另一端对象标识";
      return;
    }
    fixedOption.value = { value: current.entityPrimaryKey, label: current.entityName, token: JSON.stringify(current.entityPrimaryKey) };
    await fetchEntityOptions(1);
  }

  /** @description 按关键词从第一页查询，保留已选实体。 @param value 搜索关键词。 @returns 查询结束。 */
  async function searchEntityOptions(value: string): Promise<void> {
    keyword.value = value;
    await fetchEntityOptions(1);
  }

  /** @description 按原始主键选择实体，保留其类型。 @param key 实体主键，空值表示清空。 */
  function selectOtherEntity(key: unknown): void {
    const option = entityOptions.value.find((item) => item.token === JSON.stringify(key));
    selectedOption.value = option;
    if (fixedSide.value === "source") targetKey.value = option?.value;
    else if (fixedSide.value === "target") sourceKey.value = option?.value;
  }

  /**
   * @description 编辑态锁定两端实体主键与展示名，不再请求远端选项。
   * @param seed 列表行两端对象、主键与展示名。
   */
  function applyLockedEntityEndpoints(seed: {
    ontologyFrom?: string;
    ontologyTo?: string;
    entityPrimaryKeyFrom: unknown;
    entityPrimaryKeyTo: unknown;
    displayNameFrom?: string;
    displayNameTo?: string;
  }): void {
    resetEntityOptions();
    if (disposed) return;
    const current = getIdentity();
    const fromLabel = seed.displayNameFrom?.trim() || String(seed.entityPrimaryKeyFrom);
    const toLabel = seed.displayNameTo?.trim() || String(seed.entityPrimaryKeyTo);
    sourceKey.value = seed.entityPrimaryKeyFrom;
    targetKey.value = seed.entityPrimaryKeyTo;
    if (seed.ontologyFrom === current.objectId) {
      fixedSide.value = "source";
      fixedOption.value = { value: seed.entityPrimaryKeyFrom, label: fromLabel, token: JSON.stringify(seed.entityPrimaryKeyFrom) };
      selectedOption.value = { value: seed.entityPrimaryKeyTo, label: toLabel, token: JSON.stringify(seed.entityPrimaryKeyTo) };
    } else if (seed.ontologyTo === current.objectId) {
      fixedSide.value = "target";
      fixedOption.value = { value: seed.entityPrimaryKeyTo, label: toLabel, token: JSON.stringify(seed.entityPrimaryKeyTo) };
      selectedOption.value = { value: seed.entityPrimaryKeyFrom, label: fromLabel, token: JSON.stringify(seed.entityPrimaryKeyFrom) };
    } else {
      fixedSide.value = "source";
      fixedOption.value = { value: seed.entityPrimaryKeyFrom, label: fromLabel, token: JSON.stringify(seed.entityPrimaryKeyFrom) };
      selectedOption.value = { value: seed.entityPrimaryKeyTo, label: toLabel, token: JSON.stringify(seed.entityPrimaryKeyTo) };
    }
    entityOptions.value = selectedOption.value ? [selectedOption.value] : [];
    status.value = "ready";
  }

  onScopeDispose(() => {
    disposed = true;
    resetEntityOptions();
  });
  return {
    fixedSide,
    fixedOption,
    sourceKey,
    targetKey,
    entityOptions,
    selectedOption,
    status,
    error,
    page,
    total,
    pageSize,
    keyword,
    resetEntityOptions,
    selectEntityRelation,
    applyLockedEntityEndpoints,
    fetchEntityOptions,
    searchEntityOptions,
    selectOtherEntity,
  };
}
