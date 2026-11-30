# 全局检索实例跳转实例详情页

## 需求理解

点击全局检索「实例」结果，跳转实体浏览对象页并打开对应实例详情。

## 修改范围

- `ontologyGlobalSearchRoute.ts`
- `useOntologyGlobalSearch.ts`
- `EntityBrowsingObjectProfile/index.vue`
- `ObjectProfileEntityList.vue`
- Mock / 测试

## 新增、修改和删除文件

| 动作     | 路径 |
| -------- | ---- |
| 修改     | 上表 |
| 无新依赖 |      |

## 核心实现方式

1. 复合 instanceId 取末段作主键。
2. `resolveOntologyGlobalSearchInstanceRoute` → EntityBrowsingObjectProfile。
3. 对象页按 query.instanceId 深链 openEntityDetail。

## 新增依赖及必要性

无。

## 验证方式

- 路由/主键/深链断言；format / 相关 test。
