# 应用行为测试分组模式（GROUP）

## 需求理解

- 默认 GROUP；OBJECT/CARTESIAN 禁用暂未开放。
- 多组：每组入参 PROPERTY 绑定 + 关系 From/To 单选；出参与 EXTERNAL 共用一份。
- 请求：`inputMode=GROUP`，`inputParams` 二维数组，`entityPrimaryKeys` 按组序对齐。

## 修改范围

见已确认 Plan。

## 新增、修改和删除文件

见已确认 Plan。

## 核心实现方式

见已确认 Plan。

## 新增依赖及必要性

无。

## 验证方式

TDD、format、type-check、build:verify、相关测试。
