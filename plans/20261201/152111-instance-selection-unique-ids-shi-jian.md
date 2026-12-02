# 实例分组勾选互不干扰

## 需求理解

创建主题「选择实例」时，各组勾选应互不影响。根因是不同对象实例共用主键作为 `id`。

## 修改范围

实例 id 生成与选择/提交映射；相关测试。

## 新增、修改和删除文件

- 修改：`src/views/OntologySubspaceCreate/utils/mapSubspaceCreateSelectedInstance.ts`
- 修改：`src/views/OntologySubspaceCreate/utils/mapSubspaceCreateRequest.ts`
- 修改：`tests/ontology-subspace-create.test.mjs`

## 核心实现方式

1. 实例增加 `primaryKey`；`id` 改为 `${objectId}::${primaryKey}`。
2. 提交时用 `primaryKey` 写入 `selectedInstancePrimaryKeys`。
3. 测试覆盖同主键不同对象互不串选，并同步映射/请求断言。

## 新增依赖及必要性

无

## 验证方式

- 相关单测 RED → GREEN
- `format:check`
- `type-check` / `build:verify`
