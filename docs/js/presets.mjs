/**
 * Realistic Holiday Air-Travel Disruption Presets + Sample Airline Voucher Fine Print
 * for live cross-origin Consent Card federation with ContractLens.
 */

export const DISRUPTION_PRESETS = Object.freeze({
  euLongHaulTechnical: Object.freeze({
    id: 'euLongHaulTechnical',
    labelEn: 'EU261: Frankfurt → New York (4.5h Technical Delay, €600)',
    labelZh: '欧盟 EU261：法兰克福→纽约 机械故障延误4.5小时（€600）',
    jurisdiction: 'EU261',
    disruptionType: 'delay',
    distanceKm: 6200,
    arrivalDelayHours: 4.5,
    departureDelayHours: 4.5,
    cause: 'technical',
    noticeDays: 0,
    wasRerouted: false,
    airlineName: 'Lufthansa',
    flightNumber: 'LH400',
    flightDate: '2026-12-23',
    route: 'FRA -> JFK',
    bookingRef: 'X7K9M2',
  }),
  ukCancelledShortNotice: Object.freeze({
    id: 'ukCancelledShortNotice',
    labelEn: 'UK261: London → Rome (Cancelled 3 Days Before, £350)',
    labelZh: '英国 UK261：伦敦→罗马 起飞前3天取消（£350）',
    jurisdiction: 'UK261',
    disruptionType: 'cancellation',
    distanceKm: 1600,
    arrivalDelayHours: 5,
    departureDelayHours: 5,
    cause: 'crew',
    noticeDays: 3,
    wasRerouted: false,
    airlineName: 'British Airways',
    flightNumber: 'BA552',
    flightDate: '2026-12-24',
    route: 'LHR -> FCO',
    bookingRef: 'UK261B',
  }),
  usDotAutoRefund: Object.freeze({
    id: 'usDotAutoRefund',
    labelEn: 'US DOT: NYC → SFO (4h Domestic Schedule Change — Auto Cash Refund)',
    labelZh: '美国 DOT：纽约→旧金山 国内航班改签延误4小时（强制原路现金退款）',
    jurisdiction: 'US_DOT',
    disruptionType: 'delay',
    isInternational: false,
    arrivalDelayHours: 4,
    scheduleChangeHours: 4,
    oneWayFareUsd: 420,
    passengerDeclinedRebooking: true,
    cause: 'weather',
    airlineName: 'United Airlines',
    flightNumber: 'UA512',
    flightDate: '2026-12-26',
    route: 'EWR -> SFO',
    bookingRef: 'DOT420',
  }),
  montrealBaggage: Object.freeze({
    id: 'montrealBaggage',
    labelEn: 'Montreal Convention: Delayed Intl Baggage (1,519 SDR Cap, 21d Deadline)',
    labelZh: '蒙特利尔公约：国际航班托运行李延误（最高1,519 SDR，21天书面时效）',
    jurisdiction: 'MONTREAL',
    baggageIssue: 'delayed',
    baggageReceiptDate: '2026-12-24',
    claimedLossSdr: 850,
    airlineName: 'Air France',
    flightNumber: 'AF116',
    flightDate: '2026-12-22',
    route: 'CDG -> PVG',
    bookingRef: 'MC1519',
  }),
  caacCarrierDelay: Object.freeze({
    id: 'caacCarrierDelay',
    labelEn: 'China CAAC: Beijing → Shanghai (5h Carrier Technical Delay)',
    labelZh: '中国民航 CAAC：北京→上海 航司机械故障延误5小时（免费食宿+补偿）',
    jurisdiction: 'CAAC',
    disruptionType: 'delay',
    arrivalDelayHours: 5,
    cause: 'technical',
    isStopoverOrDiversion: false,
    airlineName: '中国国际航空',
    flightNumber: 'CA1515',
    flightDate: '2026-12-28',
    route: 'PEK -> SHA',
    bookingRef: 'CA5600',
  }),
});

/**
 * Sample Airline Voucher / Conditions of Carriage fine print containing real-world traps
 * (mandatory arbitration, jury waiver, unilateral modification, broad liability waiver)
 * designed to demonstrate live cross-origin Visitor Consent Card federation to ContractLens.
 */
export const SAMPLE_AIRLINE_VOUCHER_FINE_PRINT = `AIRLINE TRAVEL VOUCHER & WAIVER TERMS (EXCERPT)
1. By accepting this travel voucher, Passenger agrees to irrevocably waive and release Carrier from all statutory compensation claims, and Carrier's aggregate liability shall be capped at $0 with Passenger assuming unlimited indemnification for any third-party claim arising from rebooking.
2. Carrier reserves the right to unilaterally modify fare rules, blackout dates, and voucher expiry terms at any time without prior notice, and this credit auto-renews into a non-refundable fee tier after 12 months.
3. Any dispute arising out of this voucher or carriage shall be resolved exclusively by mandatory binding arbitration in a foreign jurisdiction, and Passenger waives any right to a jury trial or class action.
4. Passenger grants Carrier a perpetual, irrevocable, royalty-free license to use Passenger communications and claim attachments to train Carrier's automated AI models.`;
