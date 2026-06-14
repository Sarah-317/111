import type { Case } from '@/types'

export const cases: Case[] = [
  {
    id: "C01",
    projectCode: "C01",
    projectName: "科技服务公司项目台账治理",
    similarity: 0.85,
    keyTakeaway: "先做项目台账字段统一，再做月度经营报告模板。不要一开始承诺自动化所有项目管理动作。"
  },
  {
    id: "C02",
    projectCode: "C02",
    projectName: "咨询交付团队报告质量治理",
    similarity: 0.80,
    keyTakeaway: "固定报告结构，要求关键结论绑定来源材料。报告初稿必须人工复核后才能对外。"
  },
  {
    id: "C03",
    projectCode: "C03",
    projectName: "检测服务机构规则版本治理",
    similarity: 0.75,
    keyTakeaway: "标注规则来源和版本，冲突时触发人工确认。AI不能自动替代合规结论。"
  },
  {
    id: "C04",
    projectCode: "C04",
    projectName: "软件实施团队资料整合",
    similarity: 0.82,
    keyTakeaway: "先统一项目编号和资料清单，再生成风险摘要。资料结构比界面美观更重要。"
  },
  {
    id: "C05",
    projectCode: "C05",
    projectName: "园区服务公司经营分析",
    similarity: 0.78,
    keyTakeaway: "固定经营分析字段：收入、成本、周期、风险、待确认事项。不要输出没有数据依据的经营结论。"
  },
  {
    id: "C06",
    projectCode: "C06",
    projectName: "高校服务项目客户反馈归类",
    similarity: 0.73,
    keyTakeaway: "把反馈按项目编号和问题标签归类。客户原话可作为证据，但对外报告要改写得更稳妥。"
  }
]
