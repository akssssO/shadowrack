export type NodeStatus = 'verified' | 'drift' | 'critical';
export type PlaneType = 'control' | 'data' | 'trust';
export type WorkspaceView =
  | 'overview'
  | 'topology'
  | 'registry'
  | 'behaviour'
  | 'relationships'
  | 'investigations'
  | 'firmware'
  | 'laboratory'
  | 'demonstration'
  | 'reports';
export type ScenarioId =
  | 'baseline'
  | 'identity_conflict'
  | 'unexpected_database'
  | 'privilege_misuse'
  | 'pcr_drift';

export interface AssetNode {
  id: string;
  name: string;
  role: string;
  plane: PlaneType;
  x: number;
  y: number;
  ip: string;
  mac: string;
  spiffe_id: string;
  svid_serial: string;
  pcr0: string;
  pcr7: string;
  expected_pcr7: string;
  status: NodeStatus;
  drift_score: number;
  drift_history: number[];
  egress_kbps: number;
  anomaly_note?: string | null;
}

export interface TopologyEdge {
  id: string;
  source: string;
  target: string;
  protocol: string;
  plane: PlaneType;
  status: NodeStatus;
  throughput_mbps: number;
}

export interface TelemetrySnapshot {
  scenario: ScenarioId;
  merkle_root: string;
  verified_count: number;
  drift_count: number;
  critical_count: number;
  total_egress_gbps: number;
  timestamp_utc: string;
  nodes: AssetNode[];
  edges: TopologyEdge[];
}
