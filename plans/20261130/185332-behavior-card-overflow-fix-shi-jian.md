# 修复行为卡片内容展示不全（溢出裁切）

## 需求理解

上一轮纵向布局后，卡片底部「调用日志 / 详情」仍被裁切或叠到下一行卡片上；需保证卡片按完整内容撑开行高且按钮完整可见。

## 修改范围

仍只改 `ObjectProfileEntityBehaviors.vue` 样式；不改交互与数据流。

## 新增、修改和删除文件

- 修改：`src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityBehaviors.vue`
- 新增 / 删除：无

## 核心实现方式

1. 卡片去掉整体 `overflow: hidden`（省略号仍由标题/描述/元信息自身处理）。
2. `header` / `description` / `body` 设 `flex-shrink: 0`，避免被压矮。
3. 网格加 `grid-auto-rows: max-content`，行高按完整内容计算。
4. 去掉已无必要的 `margin-top: auto`。

## 新增依赖及必要性

无

## 验证方式

- `npm run format:check --` 该文件
- `npm run build:verify`
- 人工：双行卡片不重叠、按钮完整可见
