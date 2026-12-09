// Shared data shapes for what the app persists in appKV.
//
// These are declared globally rather than exported, because the Bankr sandbox
// runs each script in its own scope with injected globals and no module system,
// so no script can `import` a type.

/**
 * A prospect as stored in `prospects_snapshot`.
 *
 * Only the always-present identity fields are typed. Everything else
 * (research, contact, outreach, P&R render state, scores...) is written by
 * different providers — Exa, Hunter, Google Places, the Plunder & Riffle MCP —
 * and is not the same shape across sources, so the index signature keeps those
 * access paths honest without pretending they share one interface.
 */
interface Prospect {
  id: string;
  company: string;
  founder: string;
  [key: string]: any;
}
