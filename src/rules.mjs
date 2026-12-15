/**
 * FlightRights — Deterministic Statutory Air-Travel Compensation & Refund Engine.
 * Covers:
 *   1. EU EC 261/2004 (Regulation (EC) No 261/2004)
 *   2. UK261 (Air Passenger Rights and Air Travel Organisers' Licensing (Amendment) Regulations 2019)
 *   3. US DOT (14 CFR Part 260 Automatic Cash Refunds + 14 CFR Part 250 Involuntary Denied Boarding)
 *   4. Montreal Convention (1999, ICAO 2024 1,519 SDR baggage cap & Art. 31 7d/21d deadlines)
 *   5. China CAAC (《航班正常管理规定》 & 《公共航空运输旅客服务管理规定》)
 *
 * Informational statutory calculator only — does not constitute licensed legal advice.
 */

export const JURISDICTIONS = Object.freeze([
  Object.freeze({
    id: 'EU261',
    nameEn: 'EU EC 261/2004 (European Union)',
    nameZh: '欧盟 EC 261/2004 航空旅客权益条例',
    currency: 'EUR',
    symbol: '€',
    scope: 'Flights departing any EU/EEA airport, or arriving in the EU/EEA on an EU/EEA carrier.',
  }),
  Object.freeze({
    id: 'UK261',
    nameEn: 'UK261 (United Kingdom)',
    nameZh: '英国 UK261 航空旅客权益条例',
    currency: 'GBP',
    symbol: '£',
    scope: 'Flights departing any UK airport, or arriving in the UK on a UK/EU carrier.',
  }),
  Object.freeze({
    id: 'US_DOT',
    nameEn: 'US DOT (14 CFR Parts 260 & 250)',
    nameZh: '美国交通部 DOT 自动现金退款与拒载赔偿规则',
    currency: 'USD',
    symbol: '$',
    scope: 'Flights to, from, or within the United States (automatic cash refunds & involuntary denied boarding).',
  }),
  Object.freeze({
    id: 'MONTREAL',
    nameEn: 'Montreal Convention (International Baggage)',
    nameZh: '蒙特利尔公约（国际航班行李损坏/延误/遗失）',
    currency: 'SDR',
    symbol: 'SDR ',
    scope: 'International carriage between contracting states (1,519 SDR liability cap, 7d/21d notice deadlines).',
  }),
  Object.freeze({
    id: 'CAAC',
    nameEn: 'China CAAC (Flight Regularity & Passenger Service Rules)',
    nameZh: '中国民航局 CAAC《航班正常管理规定》',
    currency: 'CNY',
    symbol: '¥',
    scope: 'Domestic Chinese flights and China-originating flights governed by CAAC regulations.',
  }),
]);

export const EXTRAORDINARY_CAUSES = new Set([
  'weather',
  'atc',
  'security',
  'political_instability',
  'bird_strike',
]);

export const CARRIER_CONTROLLED_CAUSES = new Set([
  'technical',
  'crew',
  'operational',
  'overbooking',
  'unknown',
]);

export const MONTREAL_BAGGAGE_CAP_SDR = 1519; // ICAO 2024 revision effective Dec 28, 2024
export const MONTREAL_DAMAGED_DEADLINE_DAYS = 7;
export const MONTREAL_DELAYED_DEADLINE_DAYS = 21;

export const US_DOT_IDB_CAP_200_USD = 1075; // 14 CFR 250.5 inflation-adjusted cap (2024)
export const US_DOT_IDB_CAP_400_USD = 2150;

export const DISCLAIMER_EN =
  'Informational tool based on published statutory passenger rights frameworks (EC 261/2004, UK261, US 14 CFR Parts 250 & 260, Montreal Convention 1999/2024 revision, CAAC Order No. 56/2016). Not licensed legal advice.';
export const DISCLAIMER_ZH =
  '免责声明：本工具基于公开法定航空旅客权益法规（欧盟 EC 261/2004、英国 UK261、美国 DOT 14 CFR 250/260、蒙特利尔公约 2024 修订版、中国民航局《航班正常管理规定》）进行确定性规则核算，仅供信息参考，不构成正式法律意见。';

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function addDaysIso(isoDate, days) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate))) return null;
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function evalEuUk(jurisdiction, input) {
  const isUk = jurisdiction === 'UK261';
  const currency = isUk ? 'GBP' : 'EUR';
  const symbol = isUk ? '£' : '€';
  const regName = isUk ? 'UK261 (Retained Regulation (EC) No 261/2004)' : 'Regulation (EC) No 261/2004';

  const disruptionType = input.disruptionType || 'delay'; // delay | cancellation | denied_boarding
  const distanceKm = Math.max(0, Number(input.distanceKm ?? 1200));
  const arrivalDelayHours = Math.max(0, Number(input.arrivalDelayHours ?? 0));
  const departureDelayHours = Math.max(0, Number(input.departureDelayHours ?? arrivalDelayHours));
  const noticeDays = Number(input.noticeDays ?? 0);
  const cause = input.cause || 'technical';
  const isIntraEu = Boolean(input.isIntraEu);
  const wasRerouted = Boolean(input.wasRerouted);

  // Statutory distance tiers (Art. 7(1))
  let baseAmount = isUk ? 220 : 250;
  let careThresholdHours = 2;
  let rerouteHalfThresholdHours = 2;
  let tierLabel = '<= 1,500 km';

  if (distanceKm > 3500 && !isIntraEu) {
    baseAmount = isUk ? 520 : 600;
    careThresholdHours = 4;
    rerouteHalfThresholdHours = 4;
    tierLabel = '> 3,500 km';
  } else if (distanceKm > 1500) {
    baseAmount = isUk ? 350 : 400;
    careThresholdHours = 3;
    rerouteHalfThresholdHours = 3;
    tierLabel = isIntraEu && distanceKm > 3500 ? 'Intra-EU > 1,500 km' : '1,500–3,500 km';
  }

  const isExtraordinary = EXTRAORDINARY_CAUSES.has(cause);
  const rightToCare =
    disruptionType === 'denied_boarding' ||
    disruptionType === 'cancellation' ||
    departureDelayHours >= careThresholdHours;
  const rightToRefund =
    disruptionType === 'cancellation' ||
    disruptionType === 'denied_boarding' ||
    departureDelayHours >= 5;

  let eligible = false;
  let amount = 0;
  let reducedBy50Pct = false;
  const citations = [];
  const reasons = [];

  if (disruptionType === 'denied_boarding') {
    // Art. 4(3): extraordinary circumstances defense does NOT excuse overbooking / involuntary denied boarding
    eligible = true;
    amount = baseAmount;
    citations.push(`${regName} Art. 4(3) & Art. 7(1)`);
    reasons.push('Involuntary denied boarding triggers immediate statutory compensation regardless of extraordinary-circumstance claims.');
    if (wasRerouted && arrivalDelayHours > 0 && arrivalDelayHours <= rerouteHalfThresholdHours) {
      amount = round2(baseAmount * 0.5);
      reducedBy50Pct = true;
      citations.push(`${regName} Art. 7(2) (50% rerouting reduction)`);
      reasons.push(`Rerouted arrival delay (${arrivalDelayHours}h) is within ${rerouteHalfThresholdHours}h threshold, permitting a 50% reduction.`);
    }
  } else if (disruptionType === 'cancellation') {
    citations.push(`${regName} Art. 5 & Art. 7`);
    if (noticeDays >= 14) {
      eligible = false;
      reasons.push(`Cancellation notice was ${noticeDays} days (>= 14 days), exempting cash compensation under Art. 5(1)(c)(i); full refund or rerouting still applies under Art. 8.`);
    } else if (isExtraordinary) {
      eligible = false;
      citations.push(`${regName} Art. 5(3) (Extraordinary Circumstances)`);
      reasons.push(`Reported cause (${cause}) qualifies as extraordinary circumstances exempting Art. 7 cash compensation, though Art. 8 refund/rerouting and Art. 9 right-to-care STILL apply.`);
    } else {
      eligible = true;
      amount = baseAmount;
      reasons.push(`Cancellation with ${noticeDays} days notice (< 14 days) due to carrier-controlled cause (${cause}) qualifies for ${tierLabel} statutory compensation.`);
      if (wasRerouted && arrivalDelayHours > 0 && arrivalDelayHours <= rerouteHalfThresholdHours) {
        amount = round2(baseAmount * 0.5);
        reducedBy50Pct = true;
        citations.push(`${regName} Art. 7(2) (50% rerouting reduction)`);
        reasons.push(`Rerouted arrival within ${rerouteHalfThresholdHours}h allows 50% reduction.`);
      }
    }
  } else {
    // Flight delay (Sturgeon v Condor, ECJ C-402/07)
    citations.push(`${regName} Art. 6, Art. 7 & ECJ Sturgeon (C-402/07)`);
    if (arrivalDelayHours < 3) {
      eligible = false;
      reasons.push(`Arrival delay (${arrivalDelayHours}h) is below the 3-hour threshold required for cash compensation.`);
    } else if (isExtraordinary) {
      eligible = false;
      citations.push(`${regName} Art. 5(3) (Extraordinary Circumstances)`);
      reasons.push(`Reported cause (${cause}) is an extraordinary circumstance exempting cash compensation, though Art. 9 right-to-care STILL applies.`);
    } else {
      eligible = true;
      amount = baseAmount;
      if (distanceKm > 3500 && !isIntraEu && arrivalDelayHours < 4) {
        amount = round2(baseAmount * 0.5);
        reducedBy50Pct = true;
        citations.push(`${regName} Art. 7(2)(c) (3–4h long-haul 50% reduction)`);
        reasons.push('Long-haul (>3,500 km) arrival delay between 3h and 4h is subject to a 50% reduction under ECJ Nelson/Sturgeon & Art. 7(2)(c).');
      } else {
        reasons.push(`Arrival delay of ${arrivalDelayHours}h (>= 3h) on a ${tierLabel} flight caused by ${cause} qualifies for full statutory compensation.`);
      }
    }
  }

  if (rightToCare) {
    citations.push(`${regName} Art. 9 (Right to Care: meals, refreshments, hotel if overnight)`);
  }
  if (rightToRefund) {
    citations.push(`${regName} Art. 8 (Full cash refund within 7 days or rerouting)`);
  }

  return {
    jurisdiction,
    regulation: regName,
    disruptionType,
    eligibleForCashCompensation: eligible,
    compensationAmount: amount,
    baseTierAmount: baseAmount,
    reducedBy50Pct,
    currency,
    symbol,
    tierLabel,
    automaticCashRefundEligible: rightToRefund,
    rightToCareEligible: rightToCare,
    extraordinaryCircumstancesApplied: isExtraordinary && disruptionType !== 'denied_boarding',
    citations,
    reasons,
    deadlines: [
      isUk
        ? 'UK limitation period: generally 6 years (England/Wales) or 5 years (Scotland).'
        : 'EU limitation period varies by member state (typically 2–6 years from flight date).',
    ],
    disclaimer: DISCLAIMER_EN,
  };
}

function evalUsDot(input) {
  const disruptionType = input.disruptionType || 'delay';
  const isInternational = Boolean(input.isInternational);
  const arrivalDelayHours = Math.max(0, Number(input.arrivalDelayHours ?? 0));
  const scheduleChangeHours = Math.max(0, Number(input.scheduleChangeHours ?? arrivalDelayHours));
  const oneWayFareUsd = Math.max(0, Number(input.oneWayFareUsd ?? 0));
  const passengerDeclinedRebooking = input.passengerDeclinedRebooking !== false;

  const significantThreshold = isInternational ? 6 : 3;
  const citations = [];
  const reasons = [];

  let eligibleCashComp = false;
  let compAmount = 0;
  let autoCashRefund = false;

  if (disruptionType === 'denied_boarding') {
    citations.push('US DOT 14 CFR § 250.5 (Involuntary Denied Boarding Compensation)');
    const fourHundredThreshold = isInternational ? 4 : 2;
    if (arrivalDelayHours < 1) {
      eligibleCashComp = false;
      reasons.push('Rerouted arrival delay is under 1 hour; no mandatory DOT denied-boarding cash compensation.');
    } else if (arrivalDelayHours <= fourHundredThreshold) {
      eligibleCashComp = true;
      compAmount = oneWayFareUsd > 0 ? round2(Math.min(oneWayFareUsd * 2, US_DOT_IDB_CAP_200_USD)) : US_DOT_IDB_CAP_200_USD;
      reasons.push(`Involuntary denied boarding with ${arrivalDelayHours}h arrival delay qualifies for 200% of one-way fare, capped at $${US_DOT_IDB_CAP_200_USD}.`);
    } else {
      eligibleCashComp = true;
      compAmount = oneWayFareUsd > 0 ? round2(Math.min(oneWayFareUsd * 4, US_DOT_IDB_CAP_400_USD)) : US_DOT_IDB_CAP_400_USD;
      reasons.push(`Involuntary denied boarding with ${arrivalDelayHours}h arrival delay (> ${fourHundredThreshold}h) qualifies for 400% of one-way fare, capped at $${US_DOT_IDB_CAP_400_USD}.`);
    }
    autoCashRefund = passengerDeclinedRebooking;
    if (autoCashRefund) citations.push('US DOT 14 CFR § 260.5 (Automatic Cash Refund)');
  } else {
    citations.push('US DOT 14 CFR Part 260 (Refunds and Other Consumer Protections, 2024 Final Rule)');
    const isCancelledOrSigChanged =
      disruptionType === 'cancellation' || scheduleChangeHours >= significantThreshold;
    if (isCancelledOrSigChanged && passengerDeclinedRebooking) {
      autoCashRefund = true;
      reasons.push(
        disruptionType === 'cancellation'
          ? 'Flight cancellation entitles you to an automatic cash refund to original payment method (even for weather/ATC) if you decline rebooking or travel vouchers.'
          : `Schedule change/delay of ${scheduleChangeHours}h meets the US DOT significant-change threshold (>= ${significantThreshold}h ${isInternational ? 'international' : 'domestic'}), entitling you to an automatic cash refund if you choose not to travel.`,
      );
    } else {
      autoCashRefund = false;
      reasons.push(
        `Does not meet the US DOT automatic cash refund threshold (requires cancellation or >= ${significantThreshold}h ${isInternational ? 'international' : 'domestic'} change AND declining rebooking/voucher).`,
      );
    }
    reasons.push('Note: US federal law does not mandate flat cash delay payouts (unlike EU261), only refunds and airline-specific DOT Dashboard meal/hotel commitments.');
  }

  return {
    jurisdiction: 'US_DOT',
    regulation: 'US DOT 14 CFR Parts 260 & 250',
    disruptionType,
    eligibleForCashCompensation: eligibleCashComp,
    compensationAmount: compAmount,
    baseTierAmount: compAmount,
    reducedBy50Pct: false,
    currency: 'USD',
    symbol: '$',
    tierLabel: isInternational ? 'US International (>=6h refund threshold)' : 'US Domestic (>=3h refund threshold)',
    automaticCashRefundEligible: autoCashRefund,
    rightToCareEligible: false,
    extraordinaryCircumstancesApplied: false,
    citations,
    reasons,
    deadlines: [
      'Automatic refund timeline under 14 CFR § 260.5: within 7 business days (credit card) or 20 calendar days (other payment methods).',
    ],
    disclaimer: DISCLAIMER_EN,
  };
}

function evalMontreal(input) {
  const baggageIssue = input.baggageIssue || 'delayed'; // damaged | delayed | lost
  const receiptDate = input.baggageReceiptDate || input.flightDate || null;
  const claimedLossSdr = Math.max(0, Number(input.claimedLossSdr ?? 0));
  const cappedClaimSdr = claimedLossSdr > 0 ? round2(Math.min(claimedLossSdr, MONTREAL_BAGGAGE_CAP_SDR)) : MONTREAL_BAGGAGE_CAP_SDR;

  const citations = [
    'Montreal Convention (1999) Art. 17(2) & Art. 22(2) (2024 ICAO revision: 1,519 SDR cap)',
    'Montreal Convention Art. 31(2) (Strict written complaint deadlines)',
  ];
  const reasons = [];
  const deadlines = [];

  if (baggageIssue === 'damaged') {
    const due = addDaysIso(receiptDate, MONTREAL_DAMAGED_DEADLINE_DAYS);
    reasons.push(
      `Damaged checked baggage is reimbursable up to ${MONTREAL_BAGGAGE_CAP_SDR} SDR (~$2,000 USD) upon documented receipts, provided written notice is filed within ${MONTREAL_DAMAGED_DEADLINE_DAYS} days of receipt.`,
    );
    deadlines.push(
      due
        ? `STRICT WRITTEN NOTICE DEADLINE (7 days from ${receiptDate}): ${due}`
        : 'STRICT WRITTEN NOTICE DEADLINE: within 7 days from receipt of damaged baggage (Art. 31(2)).',
    );
  } else if (baggageIssue === 'lost') {
    reasons.push(
      `Checked baggage delayed > 21 days (or admitted lost by carrier) is deemed lost under Art. 17(3), claimable up to ${MONTREAL_BAGGAGE_CAP_SDR} SDR.`,
    );
    deadlines.push('Lawsuit limitation period: 2 years from arrival date (Art. 35).');
  } else {
    const due = addDaysIso(receiptDate, MONTREAL_DELAYED_DEADLINE_DAYS);
    reasons.push(
      `Delayed baggage entitles reimbursement of reasonable interim essentials up to ${MONTREAL_BAGGAGE_CAP_SDR} SDR (~$2,000 USD), provided written claim is filed within ${MONTREAL_DELAYED_DEADLINE_DAYS} days of baggage delivery.`,
    );
    deadlines.push(
      due
        ? `STRICT WRITTEN NOTICE DEADLINE (21 days from delivery ${receiptDate}): ${due}`
        : 'STRICT WRITTEN NOTICE DEADLINE: within 21 days from date baggage is placed at your disposal (Art. 31(2)).',
    );
  }

  return {
    jurisdiction: 'MONTREAL',
    regulation: 'Montreal Convention (1999, ICAO 2024 1,519 SDR Revision)',
    disruptionType: `baggage_${baggageIssue}`,
    eligibleForCashCompensation: true,
    compensationAmount: cappedClaimSdr,
    baseTierAmount: MONTREAL_BAGGAGE_CAP_SDR,
    reducedBy50Pct: false,
    currency: 'SDR',
    symbol: 'SDR ',
    tierLabel: `International Baggage (${baggageIssue})`,
    automaticCashRefundEligible: false,
    rightToCareEligible: false,
    extraordinaryCircumstancesApplied: false,
    citations,
    reasons,
    deadlines,
    disclaimer: DISCLAIMER_EN,
  };
}

function evalCaac(input) {
  const disruptionType = input.disruptionType || 'delay';
  const cause = input.cause || 'technical';
  const arrivalDelayHours = Math.max(0, Number(input.arrivalDelayHours ?? 0));
  const isStopoverOrDiversion = Boolean(input.isStopoverOrDiversion);

  const isCarrierControlled = !EXTRAORDINARY_CAUSES.has(cause);
  const freeMealsAndHotel = isCarrierControlled || isStopoverOrDiversion;
  const involuntaryFreeRefund = disruptionType === 'cancellation' || disruptionType === 'denied_boarding' || arrivalDelayHours >= 1;

  // Indicative carrier-tariff guideline (most major PRC airlines: ¥200 for 4-8h, ¥400 for >=8h on carrier fault)
  let indicativeCarrierTariffCny = 0;
  if (isCarrierControlled && (arrivalDelayHours >= 8 || disruptionType === 'denied_boarding')) {
    indicativeCarrierTariffCny = 400;
  } else if (isCarrierControlled && arrivalDelayHours >= 4) {
    indicativeCarrierTariffCny = 200;
  }

  const citations = [
    '中国民航局《航班正常管理规定》（交通运输部令2016年第56号）第二十九条',
    '《公共航空运输旅客服务管理规定》（交通运输部令2021年第3号）客票非自愿退改签条款',
  ];
  const reasons = [];

  if (isCarrierControlled) {
    reasons.push(
      `承运人自身原因（${cause}）导致延误/取消：航空公司必须免费提供餐食与住宿服务（第29条），并办理免费非自愿退票或改签。`,
    );
    if (indicativeCarrierTariffCny > 0) {
      reasons.push(
        `参考国内主流航司公开延误补偿标准（4-8小时约¥200、8小时及以上约¥400），具体金额以购票承运人公布的服务承诺为准。`,
      );
    }
  } else if (isStopoverOrDiversion) {
    reasons.push(
      `经停地延误或备降（原因：${cause}）：无论是否因天气/空管，依据第29条第2款，承运人均须向旅客提供免费餐食或住宿。`,
    );
  } else {
    reasons.push(
      `非承运人原因（${cause}，如天气/突发事件/空管）：航司须协助安排餐食与住宿（费用由旅客自理），但您仍享有免费非自愿退票或改签权益。`,
    );
  }

  return {
    jurisdiction: 'CAAC',
    regulation: '中国民航局《航班正常管理规定》(2016年第56号令)',
    disruptionType,
    eligibleForCashCompensation: indicativeCarrierTariffCny > 0,
    compensationAmount: indicativeCarrierTariffCny,
    baseTierAmount: indicativeCarrierTariffCny,
    reducedBy50Pct: false,
    currency: 'CNY',
    symbol: '¥',
    tierLabel: isCarrierControlled ? '承运人自身原因' : '非承运人原因（天气/空管/安全）',
    automaticCashRefundEligible: involuntaryFreeRefund,
    rightToCareEligible: freeMealsAndHotel,
    extraordinaryCircumstancesApplied: !isCarrierControlled,
    citations,
    reasons,
    deadlines: ['建议保留航司出具的《航班延误/取消证明》及登机牌，并在行程结束后尽快提交书面申诉或向民航局 12326 投诉平台反馈。'],
    disclaimer: DISCLAIMER_ZH,
  };
}

/**
 * Evaluate passenger rights and statutory compensation deterministically.
 * @param {object} input
 */
export function evaluateDisruption(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Input must be a plain object');
  }
  const jurisdiction = String(input.jurisdiction || 'EU261').toUpperCase();
  if (jurisdiction === 'EU261' || jurisdiction === 'UK261') {
    return evalEuUk(jurisdiction, input);
  }
  if (jurisdiction === 'US_DOT') {
    return evalUsDot(input);
  }
  if (jurisdiction === 'MONTREAL') {
    return evalMontreal(input);
  }
  if (jurisdiction === 'CAAC') {
    return evalCaac(input);
  }
  throw new RangeError(`Unsupported jurisdiction: ${jurisdiction}`);
}

export function listJurisdictions() {
  return JURISDICTIONS.map((j) => ({ ...j }));
}
