from pydantic import BaseModel
from typing import List, Literal, Optional

NodeStatus = Literal["verified", "drift", "critical"]
PlaneType = Literal["control", "data", "trust"]

class AssetNode(BaseModel):
    id: str
    name: str
    role: str
    plane: PlaneType
    x: float
    y: float
    ip: str
    mac: str
    spiffe_id: str
    svid_serial: str
    pcr0: str
    pcr7: str
    expected_pcr7: str
    status: NodeStatus
    drift_score: int
    drift_history: List[int]
    egress_kbps: float
    anomaly_note: Optional[str] = None

class TopologyEdge(BaseModel):
    id: str
    source: str
    target: str
    protocol: str
    plane: PlaneType
    status: NodeStatus
    throughput_mbps: int

class TelemetrySnapshot(BaseModel):
    scenario: str
    merkle_root: str
    verified_count: int
    drift_count: int
    critical_count: int
    total_egress_gbps: float
    timestamp_utc: str
    nodes: List[AssetNode]
    edges: List[TopologyEdge]
