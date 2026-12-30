# 系统日志状态改为中文并按颜色区分

## 需求理解

系统日志列表的操作状态改为中文展示：`SUCCESS` 显示成功，`FAIL` 显示失败，`DENIED` 显示拒绝，并用不同颜色区分。查询仍提交英文枚举。

## 修改范围

- 系统日志列表状态列
- 状态文案和标签类型映射
- 对应测试

## 新增、修改和删除文件

- 修改：`src/views/SystemLog/index.vue`
- 新增：`src/views/SystemLog/utils/formatSystemLogStatus.ts`
- 修改：`tests/system-log.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

- 状态列改为 `el-tag`。
- 成功用 `success`，失败用 `danger`，拒绝用 `warning`。
- 未知状态显示接口原文，标签类型用 `info`。
- 空状态不显示标签。
- 颜色区分同时保留中文文案。

## 新增依赖及必要性

无。

## 验证方式

TDD：先改测试。然后执行任务测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、任务文件 format。浏览器进入系统日志，核对三种状态的中文和颜色。
