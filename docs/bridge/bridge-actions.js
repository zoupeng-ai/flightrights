// Shared public read-only bridge actions for FlightRights.
// Loaded by bridge/agent-manifest.json in the hidden action-bridge frame.
// Exposes ONLY deterministic public read-only capabilities with callerOrigins: ["*"].
// FlightRights has no write actions and never accesses private passenger data across origins.

import {
  evaluate_disruption,
  generate_claim_letter,
  list_jurisdictions,
} from '../js/site-actions.mjs';

class BridgeActions {
  /**
   * Exact allowlisted partner origins for any restricted or non-public actions.
   */
  static CALLERS = [
    'https://zoupeng-ai.github.io',
  ];

  /**
   * Any agent site on the web, used strictly for public read-only passenger-rights
   * calculations and statutory catalogs that read no visitor page state and modify nothing.
   */
  static EVERY_SITE = ['*'];

  static registerActions(actions) {
    actions.register(BridgeActions.listJurisdictionsAction());
    actions.register(BridgeActions.evaluateDisruptionAction());
    actions.register(BridgeActions.generateClaimLetterAction());
  }

  static listJurisdictionsAction() {
    return {
      name: 'list_jurisdictions',
      description: 'Read the 5 public air-travel passenger-rights regimes supported by FlightRights (EU261, UK261, US DOT, Montreal Convention, China CAAC). Changes nothing.',
      effect: 'read',
      availability: 'bridge',
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {},
      },
      execute: list_jurisdictions,
    };
  }

  static evaluateDisruptionAction() {
    return {
      name: 'evaluate_disruption',
      description: 'Run a stateless deterministic read-only statutory compensation, refund, right-to-care, and baggage-deadline evaluation for caller-supplied flight disruption parameters. Changes nothing.',
      effect: 'read',
      availability: 'bridge',
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['jurisdiction'],
        properties: {
          jurisdiction: {
            type: 'string',
            enum: ['EU261', 'UK261', 'US_DOT', 'MONTREAL', 'CHINA_CAAC'],
            description: 'Passenger-rights regime code from list_jurisdictions.',
          },
          disruptionType: {
            type: 'string',
            description: 'Disruption type (delay, cancellation, denied_boarding, baggage_damaged, baggage_delayed).',
          },
          distanceKm: {
            type: 'number',
            minimum: 0,
            description: 'Flight distance in kilometers.',
          },
          arrivalDelayHours: {
            type: 'number',
            minimum: 0,
            description: 'Arrival delay duration in hours.',
          },
          cause: {
            type: 'string',
            description: 'Reported disruption cause (e.g. technical, weather, atc, crew).',
          },
          noticeDays: {
            type: 'number',
            minimum: 0,
            description: 'Advance cancellation notice in days.',
          },
          intraEu: {
            type: 'boolean',
            description: 'Whether the flight is intra-EU.',
          },
          international: {
            type: 'boolean',
            description: 'Whether the flight is international (for US DOT thresholds).',
          },
          oneWayFareUsd: {
            type: 'number',
            minimum: 0,
            description: 'One-way fare in USD for US DOT denied-boarding calculation.',
          },
          rerouteDelayHours: {
            type: 'number',
            minimum: 0,
            description: 'Rerouted arrival delay in hours.',
          },
          incidentDate: {
            type: 'string',
            format: 'date',
            description: 'Incident or baggage receipt date (YYYY-MM-DD) for Montreal deadlines.',
          },
          atOrigin: {
            type: 'boolean',
            description: 'Whether delay occurred at origin airport (China CAAC).',
          },
        },
      },
      execute: evaluate_disruption,
    };
  }

  static generateClaimLetterAction() {
    return {
      name: 'generate_claim_letter',
      description: 'Generate a statute-cited English or Chinese airline claim demand email draft from caller-supplied disruption details. Pure read-only draft generator that sends no emails and changes nothing.',
      effect: 'read',
      availability: 'bridge',
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['jurisdiction'],
        properties: {
          jurisdiction: {
            type: 'string',
            enum: ['EU261', 'UK261', 'US_DOT', 'MONTREAL', 'CHINA_CAAC'],
            description: 'Passenger-rights regime code.',
          },
          lang: {
            type: 'string',
            enum: ['en', 'zh'],
            description: 'Letter language (en or zh). Defaults to en.',
          },
          airline: {
            type: 'string',
            description: 'Airline name.',
          },
          flightNumber: {
            type: 'string',
            description: 'Flight number (e.g. LH400).',
          },
          flightDate: {
            type: 'string',
            description: 'Flight date (YYYY-MM-DD).',
          },
          route: {
            type: 'string',
            description: 'Origin-destination route (e.g. FRA-JFK).',
          },
          passengerName: {
            type: 'string',
            description: 'Optional placeholder or passenger name for the draft.',
          },
          bookingRef: {
            type: 'string',
            description: 'Optional placeholder or booking reference.',
          },
          disruptionType: {
            type: 'string',
            description: 'Disruption type.',
          },
          distanceKm: {
            type: 'number',
            minimum: 0,
            description: 'Flight distance in kilometers.',
          },
          arrivalDelayHours: {
            type: 'number',
            minimum: 0,
            description: 'Arrival delay duration in hours.',
          },
          cause: {
            type: 'string',
            description: 'Reported disruption cause.',
          },
        },
      },
      execute: generate_claim_letter,
    };
  }
}

export { BridgeActions };
export const registerActions = BridgeActions.registerActions;
