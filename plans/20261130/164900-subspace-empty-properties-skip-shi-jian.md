# Plan：无属性对象可跳过属性勾选

## 需求理解

创建主题配置属性步骤：对象属性表为空时不强制勾选，可继续；提交时该对象属性为空即可。

## 修改范围

- `mapSubspaceCreateObjectProperty.ts`：缺失校验跳过空属性分组
- `tests/ontology-subspace-create.test.mjs`：更新断言

## 新增、修改和删除文件

| 操作 | 路径 |
| ---- | ---- |
| 修改 | 上表 |

## 核心实现方式

仅当 `group.properties.length > 0` 且未勾选任一项时列入缺失对象。

## 新增依赖及必要性

无。

## 验证方式

`format:check`；`listSubspaceCreateObjectsMissingProperties` 相关用例
