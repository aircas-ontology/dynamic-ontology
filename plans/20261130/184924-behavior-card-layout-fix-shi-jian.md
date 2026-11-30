# 修复对象行为卡片底部排版

## 需求理解

对象画像「行为」页红框内行为卡片中间大片空白，元信息与「调用日志」「详情」挤在底部并严重截断；需恢复可读的卡片信息密度。

## 修改范围

仅 `ObjectProfileEntityBehaviors.vue` 的卡片底部布局样式；不改交互与数据流。

## 新增、修改和删除文件

- 修改：`src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityBehaviors.vue`
- 新增 / 删除：无

## 核心实现方式

1. `__body` 改为纵向布局：元信息全宽在上，按钮行在下并右对齐。
2. 网格增加 `align-items: start`，避免卡片被行高拉伸后 `margin-top: auto` 拉出大块空白。
3. 保持「调用日志」「详情」及现有点击行为不变。

## 新增依赖及必要性

无

## 验证方式

- `npm run format:check --` 该文件
- 人工：行为页卡片元信息完整可见、双按钮不挤占、无明显中间空白
