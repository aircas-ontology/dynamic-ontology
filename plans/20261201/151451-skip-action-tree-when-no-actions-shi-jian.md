# 无行为时跳过行为树查询

## 需求理解

无行为或未选行为时可跳过行为与行为树；且不调用查询行为树接口。有已选行为时仍按现逻辑查询。

## 修改范围

主题创建页行为树加载与步进逻辑；补充相关测试。

## 新增、修改和删除文件

- 修改：`src/views/OntologySubspaceCreate/index.vue`
- 修改：`tests/ontology-subspace-create.test.mjs`

## 核心实现方式

1. `loadSelectedSpaceActionTrees`：已选行为解析出的 `actionApis` 为空时，清空树列表与勾选，状态置 `empty`，直接 return，不请求接口。
2. 保持第六、七步可选；空列表仍可下一步/创建。
3. 测试断言无已选行为时提前 empty 且不走接口调用路径。

## 新增依赖及必要性

无

## 验证方式

- 相关单测 RED → GREEN
- `format:check`
- `type-check` / `build:verify`（应用代码变更）
