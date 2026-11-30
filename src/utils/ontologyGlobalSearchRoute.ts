import type { OntologyGlobalSearchItem } from "@/types";
import type { RouteLocationRaw } from "vue-router";

/**
 * @description 将全局检索结果解析为可跳转的命名路由；同步支持空间与关系分组。
 * @param item 检索结果条目。
 * @returns 路由位置；不支持的类型或缺少 spaceId 时返回 null。
 */
export function resolveOntologyGlobalSearchRoute(item: OntologyGlobalSearchItem): RouteLocationRaw | null {
  if (item.spaceId === undefined || item.spaceId === null || !Number.isFinite(item.spaceId)) {
    return null;
  }
  const spaceId = String(item.spaceId);
  const themeQuery = item.spaceType === 1 ? { spaceName: item.spaceName, from: "theme-space-management", spaceType: "1" } : undefined;
  if (item.type === "空间") {
    return {
      name: "OntologySpaceManagementDetailObject",
      params: { spaceId },
      ...(themeQuery ? { query: themeQuery } : {}),
    };
  }
  if (item.type === "关系分组") {
    return {
      name: "OntologySpaceManagementDetailRelation",
      params: { spaceId },
      ...(themeQuery ? { query: themeQuery } : {}),
    };
  }
  return null;
}

/**
 * @description 将对象检索结果拼成对象详情「属性」Tab 路由（不再依赖 meta 接口）。
 * @param item 检索结果条目，需含 spaceId、spaceName、uniqueIdentifier、name。
 * @returns 对象详情属性 Tab 路由；缺少必要字段时返回 null。
 */
export function resolveOntologyGlobalSearchObjectRoute(item: OntologyGlobalSearchItem): RouteLocationRaw | null {
  if (item.type !== "对象") {
    return null;
  }
  if (item.spaceId === undefined || item.spaceId === null || !Number.isFinite(item.spaceId)) {
    return null;
  }
  const uniqueIdentifier = typeof item.uniqueIdentifier === "string" ? item.uniqueIdentifier.trim() : "";
  const spaceName = typeof item.spaceName === "string" ? item.spaceName.trim() : "";
  const objectName = typeof item.name === "string" ? item.name.trim() : "";
  if (!uniqueIdentifier || !spaceName || !objectName) {
    return null;
  }
  const query = {
    spaceId: String(item.spaceId),
    spaceName,
    objectName,
    ...(item.spaceType === 1 ? { from: "theme-space-management", spaceType: "1" } : {}),
  };
  return {
    name: "OntologyObjectDetailAttribute",
    params: { objectId: uniqueIdentifier },
    query,
  };
}

/**
 * @description 将属性检索结果拼成对象详情「属性」Tab 路由（不再依赖 meta 接口）。
 * @param item 检索结果条目，需含 spaceId、spaceName、ontologyName、ontologyUniqueIdentifier。
 * @returns 对象详情属性 Tab 路由；缺少必要字段时返回 null。
 */
export function resolveOntologyGlobalSearchPropertyRoute(item: OntologyGlobalSearchItem): RouteLocationRaw | null {
  if (item.type !== "属性") {
    return null;
  }
  if (item.spaceId === undefined || item.spaceId === null || !Number.isFinite(item.spaceId)) {
    return null;
  }
  const ontologyUniqueIdentifier = typeof item.ontologyUniqueIdentifier === "string" ? item.ontologyUniqueIdentifier.trim() : "";
  const spaceName = typeof item.spaceName === "string" ? item.spaceName.trim() : "";
  const objectName = typeof item.ontologyName === "string" ? item.ontologyName.trim() : "";
  if (!ontologyUniqueIdentifier || !spaceName || !objectName) {
    return null;
  }
  const query = {
    spaceId: String(item.spaceId),
    spaceName,
    objectName,
    ...(item.spaceType === 1 ? { from: "theme-space-management", spaceType: "1" } : {}),
  };
  return {
    name: "OntologyObjectDetailAttribute",
    params: { objectId: ontologyUniqueIdentifier },
    query,
  };
}

/**
 * @description 从检索返回的复合实例 id 中解析实体主键（末段）；无点号则整串使用。
 * @param instanceId 检索实例 id。
 * @returns 实体主键文本；空串表示无效。
 */
export function resolveOntologyGlobalSearchEntityPrimaryKey(instanceId: string): string {
  const text = instanceId.trim();
  if (!text) return "";
  const dotIndex = text.lastIndexOf(".");
  if (dotIndex === -1) return text;
  return text.slice(dotIndex + 1).trim();
}

/**
 * @description 将实例检索结果拼成实体浏览对象页并携带深链打开详情的 query。
 * @param item 检索结果条目，需含 spaceId、uniqueIdentifier、instanceId。
 * @returns 实体浏览对象页路由；缺少必要字段时返回 null。
 */
export function resolveOntologyGlobalSearchInstanceRoute(item: OntologyGlobalSearchItem): RouteLocationRaw | null {
  if (item.type !== "实例") {
    return null;
  }
  if (item.spaceId === undefined || item.spaceId === null || !Number.isFinite(item.spaceId)) {
    return null;
  }
  const uniqueIdentifier = typeof item.uniqueIdentifier === "string" ? item.uniqueIdentifier.trim() : "";
  const rawInstanceId = typeof item.instanceId === "string" ? item.instanceId.trim() : "";
  const entityPrimaryKey = resolveOntologyGlobalSearchEntityPrimaryKey(rawInstanceId);
  if (!uniqueIdentifier || !entityPrimaryKey) {
    return null;
  }
  const spaceName = typeof item.spaceName === "string" ? item.spaceName.trim() : "";
  const objectName = typeof item.ontologyName === "string" ? item.ontologyName.trim() : "";
  const entityName = typeof item.name === "string" ? item.name.trim() : "";
  const query: Record<string, string> = {
    instanceId: entityPrimaryKey,
  };
  if (spaceName) query.spaceName = spaceName;
  if (objectName) query.objectName = objectName;
  if (entityName) query.entityName = entityName;
  if (item.spaceType === 1) {
    query.from = "theme-space-management";
    query.spaceType = "1";
  }
  return {
    name: "EntityBrowsingObjectProfile",
    params: {
      spaceId: String(item.spaceId),
      objectId: uniqueIdentifier,
    },
    query,
  };
}
