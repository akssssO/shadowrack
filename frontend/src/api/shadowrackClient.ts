import { NodeStatus, ScenarioId, TelemetrySnapshot } from '../types';
import { buildLocalSnapshot } from '../data/mockTopology';

const configuredApiBase = import.meta.env.VITE_API_BASE?.trim();
const API_BASE = configuredApiBase
  ? configuredApiBase.replace(/\/$/, '')
  : import.meta.env.DEV
  ? '/api'
  : null;

export interface ClientResult {
  snapshot: TelemetrySnapshot;
  liveApi: boolean;
}

export async function fetchInitialState(): Promise<ClientResult> {
  if (!API_BASE) return { snapshot: buildLocalSnapshot('baseline'), liveApi: false };
  try {
    const res = await fetch(`${API_BASE}/state`);
    if (!res.ok) throw new Error('API offline');
    const data: TelemetrySnapshot = await res.json();
    return { snapshot: data, liveApi: true };
  } catch {
    return { snapshot: buildLocalSnapshot('baseline'), liveApi: false };
  }
}

export async function triggerScenario(scenario: ScenarioId): Promise<ClientResult> {
  if (!API_BASE) return { snapshot: buildLocalSnapshot(scenario), liveApi: false };
  try {
    const res = await fetch(`${API_BASE}/scenarios/${scenario}`, { method: 'POST' });
    if (!res.ok) throw new Error('API offline');
    const data: TelemetrySnapshot = await res.json();
    return { snapshot: data, liveApi: true };
  } catch {
    return { snapshot: buildLocalSnapshot(scenario), liveApi: false };
  }
}

export async function remediateAsset(
  current: TelemetrySnapshot,
  nodeId: string,
  action: 'quarantine_reattest' | 'rotate_svid' | 'block_socket'
): Promise<ClientResult> {
  if (!API_BASE) {
    return {
      snapshot: remediateLocally(current, nodeId, action),
      liveApi: false,
    };
  }
  try {
    const res = await fetch(`${API_BASE}/assets/${nodeId}/remediate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) throw new Error('API offline');
    const data: TelemetrySnapshot = await res.json();
    return { snapshot: data, liveApi: true };
  } catch {
    return { snapshot: remediateLocally(current, nodeId, action), liveApi: false };
  }
}

function remediateLocally(
  current: TelemetrySnapshot,
  nodeId: string,
  action: 'quarantine_reattest' | 'rotate_svid' | 'block_socket'
): TelemetrySnapshot {
  const clean = buildLocalSnapshot('baseline');
  const nextNodes = current.nodes.map((node) => {
    if (node.id !== nodeId) return node;
    const golden = clean.nodes.find((candidate) => candidate.id === nodeId);
    if (!golden) return node;
    if (action === 'rotate_svid') {
      const serial = nodeId.replace(/[^a-f0-9]/gi, '').toLowerCase().padEnd(16, '0').slice(0, 16);
      return {
        ...node,
        svid_serial: `${serial.slice(0, 4)}:${serial.slice(4, 8)}:${serial.slice(8, 12)}:${serial.slice(12, 16)}`,
      };
    }
    return { ...golden };
  });
  const nextEdges = current.edges.map((edge) => {
    const source = nextNodes.find((node) => node.id === edge.source);
    const target = nextNodes.find((node) => node.id === edge.target);
    if (!source || !target) return edge;
    const status: NodeStatus =
      source.status === 'critical' || target.status === 'critical'
        ? 'critical'
        : source.status === 'drift' || target.status === 'drift'
        ? 'drift'
        : 'verified';
    return {
      ...edge,
      status,
      protocol: edge.id === 'e6' && status === 'verified' ? 'mTLS 1.3' : edge.protocol,
    };
  });

  return {
    ...current,
    nodes: nextNodes,
    edges: nextEdges,
    verified_count: nextNodes.filter((node) => node.status === 'verified').length,
    drift_count: nextNodes.filter((node) => node.status === 'drift').length,
    critical_count: nextNodes.filter((node) => node.status === 'critical').length,
  };
}
