### CARTESIAN（各取值轴自由组合）

本行为两个 LIST 入参各给 2 个候选：每个字段写成两层数组，外层是这个入参的候选（第 c 个），内层是该候选的整份列表元素，同一入参各字段的外层下标、内层下标对齐；自由组合成 4 组：

```jsonc
{
  "ontologySpaceId": 156,
  "actionApi": "1126test1",
  "inputMode": "CARTESIAN", // tracks 2 个候选 × historyTracks 2 个候选 = 4 组
  "inputParams": {
    // 相当于把单次执行的每个字段数组各套一层：外层候选、内层元素
    "tracks.deviceId": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]], // 候选 1 读第 11 行，候选 2 读第 12 行
    "tracks.time": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]],
    "tracks.longitude": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]],
    "tracks.latitude": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]],
    "tracks.height": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]],
    "tracks.speed": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]],
    "historyTracks.deviceId": [
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } }],
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } }],
    ], // 候选 1 读 21 行，候选 2 读 22 行
    "historyTracks.time": [
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } }],
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } }],
    ],
    "historyTracks.longitude": [
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } }],
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } }],
    ],
    "historyTracks.latitude": [
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } }],
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } }],
    ],
    "historyTracks.height": [
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } }],
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } }],
    ],
    "historyTracks.speed": [
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } }],
      [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } }],
    ],
  },
  "outputParams": {
    // 写回不回落到入参位置，批量必须显式给；五条通配写回行每组追加一行
    "deviceId": { "entityPrimaryKey": 1 },
    "longitude": { "entityPrimaryKey": 1 },
    "latitude": { "entityPrimaryKey": 1 },
    "time": { "entityPrimaryKey": 1 },
    "height": { "entityPrimaryKey": 1 },
  },
  "params": { "time": "2026-11-26 11:00:00" },
}
```

也可以按顶层入参名整包给同一个意思：`"tracks": [ [ 11 行 ], [ 12 行 ] ]`、`"historyTracks": [ [ 21 行 ], [ 22 行 ] ]`，与按字段名逐个给等价；页面是一条绑定行一个 key，所以示例按字段名写。

- 4 组依次是：(track 11 + history 21)、(track 11 + history 22)、(track 12 + history 21)、(track 12 + history 22)；每组一整个列表就是该候选里列出的元素（这里是单个元素）。
- 组合数 = 每个轴的候选值个数相乘，最多 50 组；只有一个候选值的入参不成为轴（各组都读它），所以本行为也可以只给 `tracks` 两个候选、`historyTracks` 给一个候选。
- 一个候选可以是一整个多元素列表：`"tracks.longitude": [ [ 11 行, 12 行 ] ]` 外层只有一个候选、内层两个元素，就是读 11、12 两行拼成的同一个列表；同一候选里各字段的元素个数必须一致，不同候选的元素个数可以不同（候选 1 轨迹 2 个元素、候选 2 轨迹 3 个元素都行），同一份列表里各元素可以来自不同实例、不同对象。
- 写回实例必须显式给：`outputParams`（出参方向不支持数组，各组共用同一位置）或对象级 `entityPrimaryKeys`；写回不回落到入参位置，都没给报「未选择实例数据，无法写回」。
- 属性值 / 实例关系 / 基础函数行为不接受候选数组（报「不支持批量测试」），行为树不能按单个行为测试。

### GROUP（各取值轴按下标配对）

写法与 CARTESIAN 相同（按字段名给两层数组），只差展开方式：各轴的第 i 个候选配成第 i 组。

```jsonc
{
  "ontologySpaceId": 156,
  "actionApi": "1126test1",
  "inputMode": "GROUP", // tracks 2 个候选，按第 1、2 个下标配成 2 组；historyTracks 只给 1 个候选，不是轴，每组都读它
  "inputParams": {
    "tracks.deviceId": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]], // 第 1 组用第 11 行，第 2 组用第 12 行
    "tracks.time": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]],
    "tracks.longitude": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]],
    "tracks.latitude": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]],
    "tracks.height": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]],
    "tracks.speed": [[{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 11 } }], [{ "entityPrimaryKey": 1, "dataPrimaryKeys": { "track": 12 } }]],
    "historyTracks.deviceId": [
      [
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } },
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } },
      ],
    ], // 只有一个候选：整份列表 21、22 两个元素
    "historyTracks.time": [
      [
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } },
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } },
      ],
    ],
    "historyTracks.longitude": [
      [
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } },
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } },
      ],
    ],
    "historyTracks.latitude": [
      [
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } },
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } },
      ],
    ],
    "historyTracks.height": [
      [
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } },
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } },
      ],
    ],
    "historyTracks.speed": [
      [
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 21 } },
        { "entityPrimaryKey": 1, "dataPrimaryKeys": { "trackHistory": 22 } },
      ],
    ],
  },
  "outputParams": {
    "deviceId": { "entityPrimaryKey": 1 },
    "longitude": { "entityPrimaryKey": 1 },
    "latitude": { "entityPrimaryKey": 1 },
    "time": { "entityPrimaryKey": 1 },
    "height": { "entityPrimaryKey": 1 },
  },
  "params": { "time": "2026-11-26 11:00:00" },
}
```

- 第 i 组 = 每个轴的第 i 个候选；各轴候选值个数必须一致，不一致直接 400（不截断、不补位），上限同样 50 组。只有一个候选的入参不成为轴，各组共用它的整份列表（上面 `historyTracks` 一个候选、内层 21、22 两个元素）。
- 本行为的轴只有 `tracks` 时，CARTESIAN 与 GROUP 展开结果相同；两个 LIST 都各给 2 个候选时，CARTESIAN 是 4 组、GROUP 是 2 组。

### OBJECT（不选实例，遍历对象下全部实例）

```jsonc
{
  "ontologySpaceId": 156,
  "actionApi": "1126test1",
  "inputMode": "OBJECT", // 自动遍历「无人机航迹」全部实例（这里 2 个 → 2 组）；只支持绑算子的行为
  "params": {
    "time": "2026-11-26 11:00:00", // 外部输入照旧必给，多组共用
  },
  "listReadRules": [
    // 子表读取规则；不配的分组按行主键倒序取最新 10 行
    { "ontologyUniqueIdentifier": "375e4a851e4944fcbf4d77ebd6d67ac3", "storageGroup": "track", "rowCount": 3, "orderByProperty": "time", "sort": "ASC" }, // 每个实例读 3 行实时轨迹，按时间正序
    { "ontologyUniqueIdentifier": "375e4a851e4944fcbf4d77ebd6d67ac3", "storageGroup": "trackHistory", "rowCount": 2, "orderByProperty": "time", "sort": "ASC" }, // 每个实例读 2 行历史轨迹
  ],
}
```

- OBJECT 不选实例和行，不能再传 `entityPrimaryKey`、`entityPrimaryKeys`、`inputParams`、`outputParams`、`dataPrimaryKey`、`linkEntityPrimaryKey`、`writeBackEntityPrimaryKey`；只支持绑算子的应用行为，属性值 / 实例关系 / 基础函数行为不能用。行为涉及多个对象时按笛卡尔积组合，不设 50 组上限。
- LIST 入参不给位置，按 `listReadRules` 读；不配规则的分组按行主键倒序取最新 10 行（绑定行配了 rowLimit 的按行数）。`listReadRules` 只在 OBJECT 模式下使用。
- `orderByProperty` 写属性 apiName，且必须属于该存储分组（子表不能按主表属性排序）。
- 关系行为在 OBJECT 模式下不传 from/to：自动遍历 From 端、To 端全部实例做笛卡尔积（自关系同样是两轴，实例两两组合），第三个对象的轴也参与；不设组合上限。
