/**
 * Static origin-validated Read-Only Action Bridge conforming to
 * Open Agentic Web MVP Profile 0.3 Section 3.4.
 *
 * Exposes ONLY read-only deterministic actions:
 *   - evaluate_disruption
 *   - generate_claim_letter
 *   - list_jurisdictions
 * Any unknown or write/mutating action fails closed.
 */

import { invokeSiteAction, READ_ONLY_ACTIONS } from './site-actions.mjs';

export const ALLOWED_BRIDGE_ORIGINS = Object.freeze([
  'https://zoupeng-ai.github.io',
]);

export function isOriginAllowed(origin, currentOrigin = '') {
  if (typeof origin !== 'string' || !origin || origin === 'null') return false;
  if (currentOrigin && origin === currentOrigin) return true;
  if (ALLOWED_BRIDGE_ORIGINS.includes(origin)) return true;
  return /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/u.test(origin);
}

export function handleBridgeMessage(data, origin, currentOrigin = '') {
  if (!data || typeof data !== 'object') return null;

  if (data.type === 'nsdeploy-action-ping') {
    return {
      type: 'nsdeploy-action-pong',
      network: 'flightrights',
      readOnlyOnly: true,
      sharedActions: [...READ_ONLY_ACTIONS],
    };
  }

  if (data.type === 'nsdeploy-action-call') {
    const requestId = data.requestId ?? null;
    if (!isOriginAllowed(origin, currentOrigin)) {
      return {
        type: 'nsdeploy-action-result',
        requestId,
        ok: false,
        error: 'ORIGIN_NOT_ALLOWED',
      };
    }
    const action = data.action;
    if (!READ_ONLY_ACTIONS.includes(action)) {
      return {
        type: 'nsdeploy-action-result',
        requestId,
        ok: false,
        error: 'ACTION_NOT_PERMITTED',
      };
    }
    try {
      const result = invokeSiteAction(action, data.params ?? {});
      return {
        type: 'nsdeploy-action-result',
        requestId,
        ok: true,
        action,
        result,
      };
    } catch (err) {
      return {
        type: 'nsdeploy-action-result',
        requestId,
        ok: false,
        action,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  return null;
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('message', (event) => {
    const response = handleBridgeMessage(
      event.data,
      event.origin,
      window.location?.origin ?? '',
    );
    if (response && event.source && typeof event.source.postMessage === 'function') {
      const targetOrigin =
        event.origin && event.origin !== 'null' ? event.origin : '*';
      event.source.postMessage(response, targetOrigin);
    }
  });
}
