# 空间 API 名称允许大写字母

## 需求理解

新建空间弹框中，API 名称当前校验为 `/^[a-z][a-z0-9_]*$/`，含大写字母时报「API 名称格式不正确」。后端确认接受大写，需要放宽为允许大写字母，其余约束不变。

## 修改范围

- 仅「新建空间」手动填写模式的 API 名称格式校验。
- 保持：首字符必须为字母、仅允许字母/数字/下划线、长度上限 63、错误文案不变。
- 不放宽 `_` 或数字开头；不修改导入模式、其他表单入口与领域层 `validateSpace`（其规则原本已允许大写）。
- 不修改后端与接口类型。

## 新增、修改和删除文件

- 修改：`src/views/OntologySpaceManagement/utils/spaceOperations.ts`（新增可测试的格式判定函数）
- 修改：`src/views/OntologySpaceManagement/components/SpaceFormDialog.vue`（改用该函数）
- 修改：`tests/ontology-space-management.test.mjs`（新增格式行为用例）
- 新增：本 Plan
- 删除：无

## 核心实现方式

1. 在空间领域工具中新增 `isValidSpaceApiName`，规则为 `/^[a-zA-Z][a-zA-Z0-9_]*$/`，作为该约束的唯一实现。
2. `SpaceFormDialog` 的保存校验改为调用该函数，错误文案与必填校验逻辑不变。
3. 先写失败测试，再实现使测试通过。

## 新增依赖及必要性

- 无。

## 验证方式

- `node --test tests/ontology-space-management.test.mjs`
- `npm test`（基线 1372 项中 75 项失败，不得新增）
- `npm run type-check`、`npm run build:verify`
- `npm run format:check -- <本次修改文件>`
- `git diff --check`、`git status --short`
- 界面实际输入 `ceshi_Ad` 后可提交，由人工验收。
