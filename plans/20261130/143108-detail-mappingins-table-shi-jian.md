# 详情抽屉改用 mappingIns 表格展示

## 需求理解

详情入出参改用 mappingIns 表格；PROPERTY 绑定为 ontologyName + propertyDisplayName，EXTERNAL 为 parameterName。

## 修改范围

- 类型、mapOntologyActionInfoToViewState、BehaviorDetailDrawer、相关测试

## 新增、修改和删除文件

| 动作     | 路径 |
| -------- | ---- |
| 修改     | 上表 |
| 无新依赖 |      |

## 核心实现方式

按已确认 Plan 执行。

## 新增依赖及必要性

无。

## 验证方式

format / 相关 test。
