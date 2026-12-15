/**
 * FlightRights Read-Only Site Actions (Open Agentic Web MVP Profile 0.3).
 * Exposes strictly read-only deterministic tools safe for local and peer invocation.
 */

import { evaluateDisruption, listJurisdictions } from './rules.mjs';
import { generateClaimLetter } from './letter.mjs';

export const READ_ONLY_ACTIONS = Object.freeze([
  'evaluate_disruption',
  'generate_claim_letter',
  'list_jurisdictions',
]);

export function evaluate_disruption(params = {}) {
  if (!params || typeof params !== 'object' || Array.isArray(params)) {
    throw new TypeError('Parameters must be a plain object.');
  }
  return evaluateDisruption(params);
}

export function generate_claim_letter(params = {}) {
  if (!params || typeof params !== 'object' || Array.isArray(params)) {
    throw new TypeError('Parameters must be a plain object.');
  }
  return generateClaimLetter(params);
}

export function list_jurisdictions() {
  const jurisdictions = listJurisdictions();
  return {
    count: jurisdictions.length,
    jurisdictions,
  };
}

const ACTION_MAP = Object.freeze({
  evaluate_disruption,
  generate_claim_letter,
  list_jurisdictions,
  website_evaluate_disruption: evaluate_disruption,
  website_generate_claim_letter: generate_claim_letter,
  website_list_jurisdictions: list_jurisdictions,
});

export const BRIDGE_ACTIONS = Object.freeze({
  evaluate_disruption: {
    readOnly: true,
    callerOrigins: ['*'],
    handler: evaluate_disruption,
  },
  generate_claim_letter: {
    readOnly: true,
    callerOrigins: ['*'],
    handler: generate_claim_letter,
  },
  list_jurisdictions: {
    readOnly: true,
    callerOrigins: ['*'],
    handler: list_jurisdictions,
  },
});

export function invokeSiteAction(actionName, params = {}) {
  if (
    typeof actionName !== 'string' ||
    !Object.prototype.hasOwnProperty.call(ACTION_MAP, actionName)
  ) {
    throw new Error(`Action not permitted or unknown: ${String(actionName)}`);
  }
  return ACTION_MAP[actionName](params);
}
