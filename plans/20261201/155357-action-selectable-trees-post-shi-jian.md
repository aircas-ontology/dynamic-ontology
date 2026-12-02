# 行为可选与行为树反查改为 POST

## 需求理解

`actionSlectApi`、`actionTreeSelectApi` 请求方式改为 POST；参数仍走 query；文档示例一并改为 POST。

## 修改范围

API 封装、文档示例、相关测试。

## 新增、修改和删除文件

- 修改：`src/apis/ontologyActionApi.ts`
- 修改：`docs/20261123/actionSlectApi.md`
- 修改：`docs/20261123/actionTreeSelectApi.md`
- 修改：`tests/ontology-subspace-create.test.mjs`

## 核心实现方式

两接口 `method` 改为 `post`，继续用 `params`；更新 JSDoc 与文档 HTTP 示例。

## 新增依赖及必要性

无

## 验证方式

- 相关单测 RED → GREEN
- `format:check`
- `build:verify`
