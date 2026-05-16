export type IncomeFieldMeta = {
  /** 中文名称 */
  label: string;
  /** 口径/补充说明（可选） */
  desc?: string;
  /** 展示格式 */
  format?: "text" | "moneyYi" | "percent" | "number" | "code";
  /** 分组（用于详情分区展示） */
  group?:
    | "股票与市场标识"
    | "报告期与数据状态"
    | "利润表核心指标"
    | "比率类指标"
    | "其他/保险字段（通常为空）";
};

export const INCOME_FIELD_DICT: Record<string, IncomeFieldMeta> = {
  // 一、股票与市场标识
  MARKET: { label: "市场代码", desc: "如 szzb=深市主板、cyb=创业板等", format: "code", group: "股票与市场标识" },
  SECUCODE: { label: "证券完整代码", desc: "带交易所后缀，例如 000001.SZ", format: "text", group: "股票与市场标识" },
  SECURITY_CODE: { label: "证券代码", desc: "不带交易所后缀，例如 000001", format: "text", group: "股票与市场标识" },
  SECURITY_NAME_ABBR: { label: "证券简称", format: "text", group: "股票与市场标识" },
  TRADE_MARKET_CODE: { label: "交易市场内部编码", format: "code", group: "股票与市场标识" },
  SECURITY_TYPE_CODE: { label: "证券类型编码", format: "code", group: "股票与市场标识" },
  INDUSTRY_CODE: { label: "行业代码", format: "code", group: "股票与市场标识" },
  INDUSTRY_NAME: { label: "行业名称", desc: "例如：银行Ⅱ、半导体等", format: "text", group: "股票与市场标识" },
  ORG_CODE: { label: "机构/公司内部编码", format: "code", group: "股票与市场标识" },

  // 二、报告期与数据状态
  REPORT_DATE: { label: "报告期", desc: "报表所属期末日期", format: "text", group: "报告期与数据状态" },
  NOTICE_DATE: { label: "公告日期", desc: "披露日期", format: "text", group: "报告期与数据状态" },
  DATE_TYPE_CODE: { label: "日期类型", desc: "如 003 可能代表一季报（口径以数据源为准）", format: "code", group: "报告期与数据状态" },
  REPORT_TYPE_CODE: { label: "报告类型", desc: "如 001 可能代表合并报表（口径以数据源为准）", format: "code", group: "报告期与数据状态" },
  DATA_STATE: { label: "数据状态", desc: "如 2 可能代表最终/已调整（口径以数据源为准）", format: "code", group: "报告期与数据状态" },

  // 三、利润表核心指标（单位：元）
  TOTAL_OPERATE_INCOME: { label: "营业总收入", format: "moneyYi", group: "利润表核心指标" },
  OPERATE_INCOME: { label: "营业收入", desc: "银行口径常与“营业总收入”一致", format: "moneyYi", group: "利润表核心指标" },
  INTEREST_NI: { label: "利息净收入", desc: "利息收入-利息支出（银行核心收入）", format: "moneyYi", group: "利润表核心指标" },
  INTEREST_NI_CALCULATE: { label: "利息净收入（计算）", format: "moneyYi", group: "利润表核心指标" },
  FEE_COMMISSION_NI: { label: "手续费及佣金净收入", format: "moneyYi", group: "利润表核心指标" },
  FCN_CALCULATE: { label: "手续费及佣金净收入（计算）", format: "moneyYi", group: "利润表核心指标" },
  INVEST_INCOME: { label: "投资收益", format: "moneyYi", group: "利润表核心指标" },
  OPERATE_EXPENSE: { label: "营业支出/费用", format: "moneyYi", group: "利润表核心指标" },
  TOTAL_OPERATE_COST: { label: "营业总成本", desc: "部分口径等同于营业支出/费用", format: "moneyYi", group: "利润表核心指标" },
  OPERATE_TAX_ADD: { label: "税金及附加", format: "moneyYi", group: "利润表核心指标" },
  MANAGE_EXPENSE: { label: "管理费用", format: "moneyYi", group: "利润表核心指标" },
  MANAGE_EXPENSE_BANK: { label: "管理费用（银行口径）", format: "moneyYi", group: "利润表核心指标" },
  SALE_EXPENSE: { label: "销售费用", format: "moneyYi", group: "利润表核心指标" },
  FINANCE_EXPENSE: { label: "财务费用", format: "moneyYi", group: "利润表核心指标" },
  OPERATE_COST: { label: "营业成本", format: "moneyYi", group: "利润表核心指标" },
  OPERATE_PROFIT: { label: "营业利润", format: "moneyYi", group: "利润表核心指标" },
  TOTAL_PROFIT: { label: "利润总额", format: "moneyYi", group: "利润表核心指标" },
  INCOME_TAX: { label: "所得税", format: "moneyYi", group: "利润表核心指标" },
  PARENT_NETPROFIT: { label: "归母净利润", format: "moneyYi", group: "利润表核心指标" },
  DEDUCT_PARENT_NETPROFIT: { label: "扣非归母净利润", format: "moneyYi", group: "利润表核心指标" },

  // 四、比率类指标（%）
  TOI_RATIO: { label: "营业收入变动", desc: "常见为同比/增速（口径以数据源为准）", format: "percent", group: "比率类指标" },
  OPERATE_PROFIT_RATIO: { label: "营业利润变动", desc: "常见为同比/增速（口径以数据源为准）", format: "percent", group: "比率类指标" },
  PARENT_NETPROFIT_RATIO: { label: "归母净利润变动", desc: "常见为同比/增速（口径以数据源为准）", format: "percent", group: "比率类指标" },
  INTEREST_NI_RATIO: { label: "利息净收入变动", desc: "常见为同比/增速（口径以数据源为准）", format: "percent", group: "比率类指标" },
  OPERATE_EXPENSE_RATIO: { label: "营业支出变动", desc: "常见为同比/增速（口径以数据源为准）", format: "percent", group: "比率类指标" },
  FCN_RATIO: { label: "手续费及佣金净收入变动", desc: "常见为同比/增速（口径以数据源为准）", format: "percent", group: "比率类指标" },
  TOE_RATIO: { label: "其他指标（TOE）", desc: "口径待补充", format: "percent", group: "比率类指标" },
  DPN_RATIO: { label: "拨备/损失准备相关指标（DPN）", desc: "口径待补充（建议对照数据源字段字典）", format: "percent", group: "比率类指标" },
  EARNED_PREMIUM_RATIO: { label: "已赚保费变动", desc: "保险字段，银行通常为空", format: "percent", group: "其他/保险字段（通常为空）" },

  // 五、保险字段（银行通常为空）
  EARNED_PREMIUM: { label: "已赚保费", desc: "保险字段，银行通常为空", format: "moneyYi", group: "其他/保险字段（通常为空）" },
  SURRENDER_VALUE: { label: "退保金", desc: "保险字段，银行通常为空", format: "moneyYi", group: "其他/保险字段（通常为空）" },
  COMPENSATE_EXPENSE: { label: "赔付支出", desc: "保险字段，银行通常为空", format: "moneyYi", group: "其他/保险字段（通常为空）" },
  PREMIUM_RECE: { label: "保费收入", desc: "保险字段，银行通常为空", format: "moneyYi", group: "其他/保险字段（通常为空）" },
};

