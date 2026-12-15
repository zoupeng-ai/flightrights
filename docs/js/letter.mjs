/**
 * Formal Bilingual (EN/ZH) Airline Compensation & Refund Demand Letter Generator.
 * Grounded strictly in deterministic evaluation output from src/rules.mjs.
 */

import { DISCLAIMER_EN, DISCLAIMER_ZH, evaluateDisruption } from './rules.mjs';

function cleanStr(val, fallback) {
  const s = String(val ?? '').trim();
  return s || fallback;
}

/**
 * Generate a copy-ready formal claim or cash-refund demand email citing exact statutes.
 * @param {object} params
 */
export function generateClaimLetter(params = {}) {
  const evaluation = params.evaluation || evaluateDisruption(params);
  const lang = params.lang === 'zh' ? 'zh' : 'en';

  const passengerName = cleanStr(params.passengerName, lang === 'zh' ? '[乘客姓名]' : '[Passenger Full Name]');
  const airlineName = cleanStr(params.airlineName, lang === 'zh' ? '[航空公司名称]' : '[Airline Customer Relations]');
  const flightNumber = cleanStr(params.flightNumber, 'LH401');
  const flightDate = cleanStr(params.flightDate, '2026-12-23');
  const route = cleanStr(params.route, 'FRA -> JFK');
  const bookingRef = cleanStr(params.bookingRef, '[PNR / Booking Reference]');

  const amountDisplay = `${evaluation.symbol}${evaluation.compensationAmount}`;
  const citationsBlock = evaluation.citations.map((c) => `- ${c}`).join('\n');
  const deadlinesBlock = evaluation.deadlines.map((d) => `- ${d}`).join('\n');

  if (lang === 'zh') {
    const subject = `正式权益申诉与赔付/退款申请 — 航班 ${flightNumber}（${flightDate}，${route}，订座号 ${bookingRef}）`;
    const demandLine = evaluation.eligibleForCashCompensation
      ? `依据上述适用法规，本人正式申请法定现金赔付/补偿金额 **${amountDisplay}**${evaluation.automaticCashRefundEligible ? '，并要求按原支付渠道全额退还未使用航段票款（不接受代金券替代）' : ''}。`
      : evaluation.automaticCashRefundEligible
        ? '依据上述适用法规，本人正式要求按**原支付方式全额现金退还**机票款项（不接受航司代金券或积分替代），并请落实法定餐食/住宿保障义务。'
        : '请贵司提供本次航班不正常的书面原因证明，并说明依据适用法规所提供的餐食、住宿及退改签保障方案。';

    const body = [
      `致 ${airlineName} 客户关系与旅客权益部门：`,
      '',
      `本人 ${passengerName} 搭乘贵司 ${flightDate} 执飞的 ${flightNumber} 航班（航线：${route}，订座记录编号：${bookingRef}），现就本次行程受阻/行李受损情况正式提交书面权益申请。`,
      '',
      '一、适用法律依据',
      citationsBlock,
      '',
      '二、具体诉求',
      demandLine,
      '',
      '三、关键时效与附注',
      deadlinesBlock,
      '',
      '请贵司在收到本函后 14 个工作日内予以书面回复并告知打款/退款进度。随函附上电子客票行程单、登机牌及延误/行李凭证。如逾期未获妥善处理，本人将保留向相关民航监管机构（如中国民航局 12326、欧盟国家执法机构 NEB、英国 CAA 或美国 DOT）正式投诉的权利。',
      '',
      `此致`,
      `申请人：${passengerName}`,
      `日期：${new Date().toISOString().slice(0, 10)}`,
      '',
      `> ${DISCLAIMER_ZH}`,
    ].join('\n');

    return { lang: 'zh', subject, body, regulation: evaluation.regulation, amountDisplay };
  }

  const subject = `Formal Statutory Claim / Cash Refund Demand — Flight ${flightNumber} (${flightDate}, ${route}, Ref: ${bookingRef})`;
  const demandLine = evaluation.eligibleForCashCompensation
    ? `Pursuant to the statutory provisions cited below, I formally request statutory compensation of **${amountDisplay}**${evaluation.automaticCashRefundEligible ? ' together with a full cash refund to my original payment method (I decline travel vouchers)' : ''}.`
    : evaluation.automaticCashRefundEligible
      ? 'Pursuant to the statutory provisions cited below, I formally request an **automatic full cash refund to my original payment method** (I decline travel vouchers or travel credits) along with any applicable statutory care reimbursement.'
      : 'Please provide written confirmation of the exact operational cause of this disruption and confirm compliance with applicable care and rerouting obligations.';

  const body = [
    `Dear ${airlineName},`,
    '',
    `I am writing as passenger ${passengerName} regarding flight ${flightNumber} on ${flightDate} (${route}, Booking Reference: ${bookingRef}) to submit a formal written claim under ${evaluation.regulation}.`,
    '',
    '1. Applicable Statutory Basis',
    citationsBlock,
    '',
    '2. Formal Demand',
    demandLine,
    '',
    '3. Key Statutory Timelines',
    deadlinesBlock,
    '',
    'Please confirm receipt and provide payment or refund confirmation within 14 days. Copies of my booking confirmation, boarding pass, and supporting receipts are attached. If this claim is not resolved promptly, I reserve the right to escalate to the relevant National Enforcement Body (NEB), UK CAA, US DOT Aviation Consumer Protection Division, or CAAC 12326.',
    '',
    'Sincerely,',
    passengerName,
    `Date: ${new Date().toISOString().slice(0, 10)}`,
    '',
    `> ${DISCLAIMER_EN}`,
  ].join('\n');

  return { lang: 'en', subject, body, regulation: evaluation.regulation, amountDisplay };
}
