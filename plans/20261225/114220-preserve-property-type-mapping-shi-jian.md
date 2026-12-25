# 保留关联对象属性数据类型

## 需求理解

属性详情接口已返回 `propertyType`，但对象属性映射传给关联数据源弹窗时遗漏该字段，导致数据类型列显示“—”。需要保留该字段并回归验证。

## 修改范围

- 在对象属性映射中加入 `propertyType`。
- 增加映射源码回归测试。
- 不修改接口、弹窗列展示和关联操作逻辑。

## 文件变更

- 修改 `src/views/OntologyObjectAttributePanel/index.vue`。
- 修改 `tests/ontology-object-attribute-panel.test.mjs`。
- 不新增依赖，不删除文件。

## 核心实现方式

在 `ontologyPropertyMappings` 的每个映射项中写入 `propertyType: item.propertyType ?? ""`，由弹窗继续按 `property.propertyType || "—"` 展示。

## 验证方式

先运行新增回归测试确认旧实现失败，再运行对象属性面板和数据源关联定向测试、类型检查、格式检查、构建验证及 `git diff --check`。
