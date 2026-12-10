# 根据对象 ID 查询关系接口文档 Plan

## 需求理解

根据用户提供的两张截图填写接口文档。用户已确认本方案。

## 修改范围与文件

- 填写已有空文件 `docs/20261207/getLinkByOntologyApi.md`，保留用户明确指定的日期目录和文件名。
- 新增本 Plan 文件，无删除文件，不修改业务源码。

## 核心实现方式

- 记录 `GET /link/by_ontology` 及必填查询参数 `ontologyUniqueIdentifier`。
- 整理 `RestResultListOntologyLinkInfoVO` 和 `OntologyLinkInfoVO` 的字段、类型与必填标记。
- 说明 `data` 为数组，截图中的 `items` 表示数组元素 Schema。
- 保留 `ontologyIconTo` 的截图说明并标注疑似笔误，不推断业务成功码或截图未展示的响应示例。

## 新增依赖

无。

## 验证方式

- 对照截图核对接口方法、路径、字段大小写、类型和必填标记。
- 仅格式化并检查本次两个 Markdown 文件。
- 检查文件内容、`git diff --check` 及 `git status --short`。
- 纯文档变更，无运行时行为修改，不执行单元测试、覆盖率、应用类型检查、构建或浏览器验证；接口契约仍需人工最终验收。
