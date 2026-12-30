# 系统日志补充筛选条件和展示列

## 需求理解

为系统日志列表增加开始时间、结束时间、状态和空间查询条件，并增加操作角色、客户端 IP、操作时间、请求接口展示字段。保留现有用户名查询，以及用户名、状态、操作角色列。

## 修改范围

- 系统日志页面查询区和列表列
- 系统日志查询逻辑与空间选项加载
- 操作时间展示格式化
- 对应测试

## 新增、修改和删除文件

- 修改：`src/views/SystemLog/index.vue`
- 修改：`src/views/SystemLog/composables/useSystemLog.ts`
- 新增：`src/views/SystemLog/utils/formatSystemLogCreateTime.ts`
- 修改：`tests/system-log.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

- 查询区保留用户名，新增两个日期时间选择器、状态下拉和空间名称下拉。
- 状态下拉提交 `SUCCESS`、`FAIL`、`DENIED`；空间下拉复用 `getOntologySpaceListInterface({ type: 2 })`，提交 `spaceId`。
- 空条件不传；查询后回到第一页。开始时间晚于结束时间时提示且不发请求。
- `startTime` 含该时刻，`endTime` 不含该时刻，按所选时间原样提交。
- 列表展示用户名、状态、操作角色、客户端 IP、操作时间、请求接口。状态和操作角色继续展示接口原值。
- 操作时间格式化为 `YYYY-MM-DD HH:mm:ss`，无法解析时显示原文。
- 空间列表加载失败时，日志列表仍可按其他条件查询，空间下拉给出错误提示。

## 新增依赖及必要性

无。

## 验证方式

TDD：先改测试。然后执行任务测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、任务文件 format。浏览器进入系统日志，核对筛选和新增列。
