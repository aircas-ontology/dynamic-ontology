# 空间管理工作区空状态统一

## 需求理解

空间管理的对象、关系、函数算子、行为、行为调度页面无数据时，统一显示现有 Element Plus 纸箱图标，图标宽度固定为 72px，图标与提示文字整体在工具栏下方的可用内容区水平、垂直居中。

## 修改范围与文件

- 修改 `src/views/ObjectWorkspacePanel/components/OntologyObjectList.vue`：补充对象为空时的统一空状态，覆盖无分类和分类均无对象的场景，适用于卡片和列表模式。
- 修改 `src/views/SpaceRelationWorkspace/index.vue`：关系列表空状态撑满可用内容区。
- 修改 `src/components/OntologyRelationGraph3d.vue`：三维关系空状态居中；二维关系已有 72px 图标和居中布局，保留并验证。
- 修改 `src/views/FunctionOperatorPanel/index.vue`：图标显式设为 72px，覆盖卡片和表格模式。
- 修改 `src/views/SpaceBehaviorWorkspace/components/BehaviorListPanel.vue`：面板及空状态撑满剩余高度，统一居中。
- 修改 `src/views/SpaceBehaviorScheduleWorkspace/index.vue`：在表格空插槽内统一图标与文案布局，保持表头及现有分页。
- 新增 `tests/workspace-empty-state.test.mjs`：渲染测试，验证空数据、空分类、有数据及不同视图下的空状态显示。
- 新增本 Plan 文件；无删除文件。

## 核心实现

复用现有 `el-empty` 和官方 `image-size` 属性，通过页面或组件 scoped SCSS 的 Flex 布局占满剩余高度并居中；对象依据分类内是否有对象判断是否存在数据。保留现有业务文案、数据、接口及操作。调整仅限主内容空状态，侧栏和弹窗不在本次范围。

公共组件仅修改已存在三维关系组件的空状态布局，不新增全局组件、不改变图实例逻辑。复用页面也会获得相同空状态外观。

## 依赖

无新增依赖。

## 验证

- TDD：先新增并运行渲染测试，确认对象缺失空状态、函数算子尺寸不一致等断言失败，再最小实现并运行通过。采用 Vue 已有编译器与 SSR 渲染验证模板实际输出，避免以源码文本检查替代渲染行为。
- 执行 `npm test`、`npm run test:coverage`，明确覆盖率为测试加载代码的统计范围。
- 执行 `npm run type-check`、`npm run build:verify`（产物仅写入系统临时目录）。
- 使用 `code-formatting` 仅格式化及检查本次明确文件列表。
- 对受影响空状态进行浏览器视觉检查：五个页面、对象与函数算子视图切换、关系二维/三维/列表、暗亮主题及溢出。缺少可用浏览器或测试入口时如实记录验证缺口，人工最终验收另行确认。
- 交付前执行 `git diff --check`、审阅任务 diff 及 `git status --short`。

## 工作区保护

用户已有 `public/configs/domainConfig.js` 修改，保留且不修改、不格式化；不读取或写入 `html/`。

## 实施与验证记录

- 已完成上述六个 Vue 文件的空状态调整，统一 72px 图标；对象空状态依据分类中是否存在对象判断，兼容现有对象模板渲染入口。
- RED：新增渲染测试初次运行，四项因对象缺少空状态、函数算子缺少显式 72px 尺寸而失败；GREEN：实现后十项全部通过。
- 相关回归：`workspace-empty-state.test.mjs`、`entity-browsing-merge.test.mjs`、`space-browse.test.mjs` 共 26 项通过。
- 最终 `npm run build:verify` 通过，产物位于系统临时目录 `dynamic-ontology-build-Cj9k7g`；定向 `format:check`、暂存区与未暂存区 `git diff --check` 通过。
- 全量 `npm test`：1381 项，1304 通过、77 失败。失败包括 AI 助手、资产创建、属性编辑、行为参数等既有实现与测试预期不一致的项目；本次没有扩大范围修复。任务相关渲染及浏览回归通过。
- `npm run test:coverage`：1382 项，1305 通过、77 失败；测试实际加载文件的行覆盖率 91.85%、分支 77.84%、函数 88.24%。分支覆盖率未达到现有 80% 门槛，整体检查未通过；该统计不代表全项目源码覆盖率。
- `npm run type-check` 未通过：包括 `DOMAIN_CONFIG.AGENT_URL` 可空、行为参数组件类型、对象列表既有表格 ref 参数类型等问题；对象列表报错行不属于本次修改行。
- `npm run check:project-conventions` 未通过：历史文档失效链接、Prettier 未排除 public、其他组件引用未定义主题变量等问题；本次未修改这些规范或组件。
- 浏览器验证未执行：启动本地 Chrome 无头浏览器的授权请求被用户拒绝，未尝试其他方式启动。SSR 渲染不等同于实际浏览器布局验收；五页居中、暗亮主题、溢出仍需人工视觉验收。
- 期间出现其他工作区修改及暂存变更（空间 API 名称相关 Plan、表单、工具与测试），已保留；未调整其内容或暂存状态。

必需全量检查仍有失败，因此此次记录表示实现和局部验证结果，不表示全项目检查或人工最终验收完成。
