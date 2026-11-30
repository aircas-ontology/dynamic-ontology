# Plan：生成 actionTreeSelectApi.md

## 需求理解

按截图与给定响应 JSON，按 `actionSlectApi.md` 体例撰写行为树反查接口文档；仅文档，不落源码。

## 修改范围

仅 `docs/20261123/actionTreeSelectApi.md`。

## 新增、修改和删除文件

| 操作 | 路径                                   |
| ---- | -------------------------------------- |
| 修改 | `docs/20261123/actionTreeSelectApi.md` |

## 核心实现方式

- GET `/ontology/action/trees/referencing`
- query：`ontologySpaceId`、`actionIds`、`actionApis`
- 响应：`RestResultListActionTreeReferencingVO` / `ActionTreeReferencingVO`
- 附 types / apis / mocks 示例

## 新增依赖及必要性

无。

## 验证方式

`npm run format:check -- docs/20261123/actionTreeSelectApi.md`
