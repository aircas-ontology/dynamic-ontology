# 合并 origin/dev_sthq_1111 到 dev_gaw

## 需求理解

将 `origin/dev_sthq_1111` 合并到当前分支 `dev_gaw`。`public/configs/domainConfig.js` 保持当前分支内容不变。

## 修改范围

- 目标分支：`dev_gaw`（`d767c24`）
- 来源：`origin/dev_sthq_1111`（`d1f5d12`）
- 共同祖先：`adcd66b`
- 待合入提交仅 `d1f5d12`（行为调度执行校验取消）
- 预检无冲突
- `public/configs/domainConfig.js`：共同祖先之后仅当前分支修改；普通 merge 应自动保留当前内容。若冲突或被改动，恢复为当前分支版本。

## 新增、修改和删除文件

合入以下文件：

- 新增 `plans/20261225/143448-allow-empty-object-relation-schedule-parameters-shi-jian.md`
- 修改 `src/composables/behavior/useBehaviorParameters.ts`
- 修改 `tests/shared-behavior-parameters.test.mjs`

本计划文件本身也会新增：

- `plans/20261230/112409-merge-dev-sthq-1111-liuyue.md`

不修改、不提交对 `public/configs/domainConfig.js` 的内容变更。

## 核心实现方式

1. 执行 `git merge origin/dev_sthq_1111`
2. 核对 `public/configs/domainConfig.js` blob 仍为 `d282a3c`；若被改动则恢复当前分支版本
3. 合并成功后创建 merge commit
4. 不 push

## 新增依赖及必要性

无

## 验证方式

- 确认 `public/configs/domainConfig.js` 与合并前当前分支一致
- `npm test`
- `npm run test:coverage`
- `npm run type-check`
- `npm run build:verify`
- 对本次合入且受 Prettier 支持的文件执行 `npm run format:check`
- `git diff --check`、`git status --short`
