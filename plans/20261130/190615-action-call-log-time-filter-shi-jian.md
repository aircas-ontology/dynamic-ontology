# 调用日志去关闭按钮并加时间筛选

## 需求理解

调用日志弹框去掉底部「关闭」按钮（仍可用右上角关闭）；增加开始时间、结束时间查询条件，并按契约 `beginTime`/`endTime` 传给日志列表接口。

## 修改范围

- `ObjectProfileActionCallLogDialog.vue`：去 footer 关闭；表上方加时间筛选与查询/重置
- `ObjectProfileEntityDetail.vue`：持有筛选状态，查询时传入 `beginTime`/`endTime`，关闭时清理
- 更新相关测试

## 新增、修改和删除文件

- 修改：`src/views/EntityBrowsingObjectProfile/components/ObjectProfileActionCallLogDialog.vue`
- 修改：`src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityDetail.vue`
- 修改：`tests/object-profile-entity-detail-view.test.mjs`
- 新增 / 删除：无（类型与 API 已含 `beginTime`/`endTime`）

## 核心实现方式

1. 删除 dialog `#footer` 关闭按钮与 `Close` 图标引用。
2. 弹框顶部增加两个 `el-date-picker`（`datetime`，`value-format="YYYY-MM-DD HH:mm:ss"`），文案「开始时间」「结束时间」，以及「查询」「重置」。
3. 父组件维护 `actionCallLogBeginTime`/`actionCallLogEndTime`；打开弹框重置为空；`fetchEntityBehaviorCallLogs` 有值时写入请求；筛选查询回到第 1 页。
4. 起止均有值且开始晚于结束时，提示错误且不发请求。

## 新增依赖及必要性

无

## 验证方式

- 相关单测 RED → GREEN
- `npm run format:check --` 任务文件
- `npm run build:verify`
