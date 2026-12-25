# 空间导入模板格式支持

## 需求理解

空间导入模板支持 JSON 与 OWL 两种下载格式。导入创建时文件选择框只接受 JSON 或 OWL 文件，并在前端校验扩展名和 MIME 类型。现有空间导入接口、提交流程和错误反馈保持不变。

## 修改范围

- 在空间导入弹窗中增加 JSON / OWL 模板下载选项。
- 引用 `ontologySpaceTemplate.owl`，保留现有 JSON 模板。
- 为导入文件选择框增加 `accept` 限制和前端格式校验。
- 增加模板下载和文件校验测试。

## 文件变更

- 修改 `src/views/OntologySpaceManagement/components/SpaceFormDialog.vue`。
- 新增 `src/assets/pages/ontologySpaceManagement/ontologySpaceTemplate.owl` 已由用户提供。
- 修改相关空间管理测试文件。
- 不修改后端接口，不新增依赖，不删除文件。

## 核心实现方式

下载模板按钮展开 JSON、OWL 两个选项，选中后分别使用现有下载工具下载 `ontologySpaceTemplate.json` 或 `ontologySpaceTemplate.owl`。文件选择控件设置 `.json,.owl,application/json,application/owl+xml`，选择文件时按小写扩展名和允许的 MIME 类型校验，非法文件清空选择并展示错误。

## 验证方式

先运行新增测试确认旧实现失败，再运行空间管理定向测试、全量测试、覆盖率、类型检查、构建验证、相关文件格式检查和 `git diff --check`。全量既有失败单独记录。
