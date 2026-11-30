# 修复同名入参绑定串选

## 需求理解

GROUP 模式下勾选 `tracks.deviceId` 实例后，顶层 `deviceId` 也出现同一标签。二者应各自独立选择。

## 根因

Picker 与绑定记录仅按叶子 `paramName` 建键：

- `collectApplicationPropertyOntologyPickers.ts`：`input::deviceId`，`seen` 去重会丢掉第二条同名路径
- `useBehaviorParameters.ts`：`list/add/remove` 绑定、`findApplicationOntologyPicker(paramName)`、UI 传 `leafRow.paramName`
- 结果：`tracks.deviceId` 与 `deviceId` 共享同一 picker / 绑定数组

请求组装已支持 `requestParamKey`，问题在状态键。

## 修改范围

- 收集/键：`src/utils/behaviorParameters/collectApplicationPropertyOntologyPickers.ts`
- 状态与查找：`src/composables/behavior/useBehaviorParameters.ts`
- UI：`BehaviorApplicationInputLeaf.vue`、出参同类查找若仍用 `paramName` 一并改为路径键
- 类型种子字段（如 seed 增加 `requestParamKey`，保留 `paramName` 展示）
- 测试：`tests/ontology-space-behavior.test.mjs` 等

## 新增、修改和删除文件

| 动作     | 路径     |
| -------- | -------- |
| 修改     | 上表所列 |
| 无新依赖 |          |

## 核心实现方式

1. **键**：`buildApplicationOntologyPickerKey(side, requestParamKey)`；storage 键同理用路径；`push*Seed` 用 `(row.requestParamKey || row.paramName)`。
2. **绑定 Map**：读写键改为 `requestParamKey`；`collectApplicationTestParamBindings` 用同一键取 records。
3. **查找**：`findApplicationOntologyPicker` / `findApplicationStorageGroupPickerForRow` / add-remove-list 以路径键为准；按行查找用 `requestParamKey` 匹配。
4. **UI**：叶子调用改为 `resolveApplicationRequestParamKey(leafRow)`，不再用裸 `paramName` 查 picker/绑定。
5. **兼容**：顶层参数 `requestParamKey === paramName` 时行为与现网一致。

## 新增依赖及必要性

无。

## 验证方式

- TDD：同名叶子不同路径生成两个 pickerKey；绑定 `tracks.deviceId` 不写入 `deviceId`。
- 更新既有顶层断言（仍为 `input::name`）。
- `format:check`、相关测试；必要时 `type-check` / `build:verify`。
