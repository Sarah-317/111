# 运行说明

## 项目信息

- 项目名称：项目管理与经营分析AI助手
- 需求编号：需求A

## 文件结构说明

```
├── answer_manifest.json   # 提交清单
├── workflow.json          # 工作流定义
├── README_运行说明.md      # 本文件
├── outputs/               # 产出物目录
│   ├── 需求A_诊断报告.md
│   ├── 需求A_数据与规则处理.md
│   └── 需求A_人工复核记录.md
├── evidence/              # 证据目录
│   ├── evidence_map.json  # 证据索引
│   ├── 01_diagnosis/      # 诊断阶段证据
│   ├── 02_sources/        # 信息来源证据
│   ├── 03_data_rules/     # 数据与规则证据
│   └── 04_ai_process/     # AI处理过程证据
│       └── AI沟通过程记录.md
└── prototype/             # 原型（选交）
    └── index.html
```

## 使用方式

1. 阅读 `outputs/` 下的诊断报告与分析记录
2. 参考 `evidence/evidence_map.json` 查看证据索引
3. 如需运行原型，打开 `prototype/index.html`

## 依赖说明

（待补充）

## 注意事项

（待补充）
