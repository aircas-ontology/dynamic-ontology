# 拆分对象画像行为「执行」与「详情」

## 需求理解

对象画像行为卡片将「执行」与「详情」分开；在「调用日志」旁增加「执行」。详情只读查看，执行只做参数与执行，不再共用带左侧详情面板的测试弹框。

## 修改范围

- 行为卡片三按钮与事件拆分
- 对象画像详情页分别打开测试弹框与详情抽屉
- 将 `BehaviorDetailDrawer` 提升为公共组件并注册
- 空间行为工作台改为引用公共抽屉
- 更新相关测试

## 新增、修改和删除文件

- 新增：`src/components/BehaviorDetailDrawer.vue`
- 修改：`src/components/register.ts`
- 修改：`src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityBehaviors.vue`
- 修改：`src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityDetail.vue`
- 修改：`src/views/SpaceBehaviorWorkspace/index.vue`
- 删除：`src/views/SpaceBehaviorWorkspace/components/BehaviorDetailDrawer.vue`
- 修改：`tests/object-profile-entity-detail-view.test.mjs`
- 修改：`tests/entity-browsing-behavior-workspace.test.mjs`
- 修改：`tests/ontology-space-behavior.test.mjs`（抽屉路径）

## 核心实现方式

1. 卡片按钮：`调用日志` | `执行` | `详情`；卡片点击打开详情。
2. `执行` → `BehaviorTestDialog` / `BehaviorTreeTestDialog`，去掉 `show-behavior-detail-panel`。
3. `详情` → 公共 `BehaviorDetailDrawer`（映射改用 `@/utils/behaviorParameters/mapOntologyActionInfoToViewState`）。
4. 工作台改从 `@/components/BehaviorDetailDrawer.vue` 引用。

## 新增依赖及必要性

无

## 验证方式

- 相关单测 RED → GREEN
- `npm run format:check --` 任务文件
- `npm run type-check`
- `npm run build:verify`
