import hashlib
import copy
from datetime import datetime, timezone
from typing import Dict, List
from models import AssetNode, TopologyEdge, TelemetrySnapshot

BASE_NODES: List[dict] = [
    {
        "id": "spire-ca-01",
        "name": "spire-ca-01",
        "role": "Root Identity Authority",
        "plane": "trust",
        "x": 180,
        "y": 150,
        "ip": "10.240.0.10",
        "mac": "02:42:ac:11:00:0a",
        "spiffe_id": "spiffe://shadowrack.internal/ns/trust/sa/spire-server",
        "svid_serial": "9f84:c12e:77a0:44b1",
        "pcr0": "8f434346648f6b96df89dda901c5176b10a6d839",
        "pcr7": "3b612c75a7b5048a435fb6ec81e52ff92d6d795a",
        "expected_pcr7": "3b612c75a7b5048a435fb6ec81e52ff92d6d795a",
        "status": "verified",
        "drift_score": 4,
        "drift_history": [3, 4, 3, 5, 4, 4, 3, 4],
        "egress_kbps": 142.5,
        "anomaly_note": None,
    },
    {
        "id": "vault-hsm-01",
        "name": "vault-hsm-01",
        "role": "Hardware Key Enclave",
        "plane": "trust",
        "x": 180,
        "y": 380,
        "ip": "10.240.0.14",
        "mac": "02:42:ac:11:00:0e",
        "spiffe_id": "spiffe://shadowrack.internal/ns/trust/sa/vault-hsm",
        "svid_serial": "4a19:e80d:31c4:902f",
        "pcr0": "1d28c120568c10e19b9d8abe8b66d0983fa3d2e1",
        "pcr7": "7c4a8d09ca3762af61e59520943dc26494f8941b",
        "expected_pcr7": "7c4a8d09ca3762af61e59520943dc26494f8941b",
        "status": "verified",
        "drift_score": 6,
        "drift_history": [5, 6, 5, 7, 6, 6, 5, 6],
        "egress_kbps": 88.2,
        "anomaly_note": None,
    },
    {
        "id": "core-spine-01",
        "name": "core-spine-01",
        "role": "EVPN-VXLAN Fabric Core",
        "plane": "control",
        "x": 450,
        "y": 265,
        "ip": "10.240.1.1",
        "mac": "02:42:ac:11:01:01",
        "spiffe_id": "spiffe://shadowrack.internal/ns/net/sa/core-spine",
        "svid_serial": "7d10:b54f:88e2:19c3",
        "pcr0": "5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8",
        "pcr7": "a94a8fe5ccb19ba61c4c0873d391e987982fbbd3",
        "expected_pcr7": "a94a8fe5ccb19ba61c4c0873d391e987982fbbd3",
        "status": "verified",
        "drift_score": 8,
        "drift_history": [7, 8, 9, 8, 7, 8, 9, 8],
        "egress_kbps": 610.0,
        "anomaly_note": None,
    },
    {
        "id": "edge-gw-01",
        "name": "edge-gw-01",
        "role": "Zero-Trust Ingress Mesh",
        "plane": "control",
        "x": 450,
        "y": 95,
        "ip": "10.240.1.254",
        "mac": "02:42:ac:11:01:fe",
        "spiffe_id": "spiffe://shadowrack.internal/ns/edge/sa/envoy-gw",
        "svid_serial": "2c88:f01a:65d9:33e7",
        "pcr0": "902fbdd2b1df0c4f70b4a5d23525e93287049281",
        "pcr7": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4",
        "expected_pcr7": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4",
        "status": "verified",
        "drift_score": 11,
        "drift_history": [9, 10, 11, 10, 12, 11, 10, 11],
        "egress_kbps": 940.4,
        "anomaly_note": None,
    },
    {
        "id": "k8s-ctrl-01",
        "name": "k8s-ctrl-01",
        "role": "Orchestration Control Plane",
        "plane": "control",
        "x": 730,
        "y": 140,
        "ip": "10.240.2.10",
        "mac": "02:42:ac:11:02:0a",
        "spiffe_id": "spiffe://shadowrack.internal/ns/kube/sa/apiserver",
        "svid_serial": "6b21:a74c:99f1:58d0",
        "pcr0": "4b227777d4dd1fc61c6f884f48641d02b4d121d3",
        "pcr7": "ef2d127de37b942baad06145e54b0c619a1f2232",
        "expected_pcr7": "ef2d127de37b942baad06145e54b0c619a1f2232",
        "status": "verified",
        "drift_score": 9,
        "drift_history": [8, 9, 8, 10, 9, 9, 8, 9],
        "egress_kbps": 420.1,
        "anomaly_note": None,
    },
    {
        "id": "worker-ml-04",
        "name": "worker-ml-04",
        "role": "GPU Inference Node",
        "plane": "data",
        "x": 745,
        "y": 360,
        "ip": "10.240.3.44",
        "mac": "02:42:ac:11:03:2c",
        "spiffe_id": "spiffe://shadowrack.internal/ns/ml/sa/inference-runner",
        "svid_serial": "1e93:d40b:52a8:76c4",
        "pcr0": "7902699be42c8a8e46fbbb4501726517e86b22c5",
        "pcr7": "2c26b46b68ffc68ff99b453c1d30413413422d70",
        "expected_pcr7": "2c26b46b68ffc68ff99b453c1d30413413422d70",
        "status": "verified",
        "drift_score": 14,
        "drift_history": [11, 13, 12, 15, 14, 13, 14, 14],
        "egress_kbps": 1820.6,
        "anomaly_note": None,
    },
    {
        "id": "nvme-san-02",
        "name": "nvme-san-02",
        "role": "Encrypted Block Storage",
        "plane": "data",
        "x": 450,
        "y": 445,
        "ip": "10.240.4.20",
        "mac": "02:42:ac:11:04:14",
        "spiffe_id": "spiffe://shadowrack.internal/ns/storage/sa/nvme-target",
        "svid_serial": "8a47:c09f:14b6:62e1",
        "pcr0": "4e07408562bedb8b60ce05c1decfe3ad16b72230",
        "pcr7": "4b227777d4dd1fc61c6f884f48641d02b4d121d3",
        "expected_pcr7": "4b227777d4dd1fc61c6f884f48641d02b4d121d3",
        "status": "verified",
        "drift_score": 5,
        "drift_history": [5, 4, 5, 6, 5, 5, 4, 5],
        "egress_kbps": 2410.0,
        "anomaly_note": None,
    },
]

BASE_EDGES: List[dict] = [
    {"id": "e1", "source": "spire-ca-01", "target": "edge-gw-01", "protocol": "SPIFFE/gRPC", "plane": "trust", "status": "verified", "throughput_mbps": 420},
    {"id": "e2", "source": "spire-ca-01", "target": "vault-hsm-01", "protocol": "PKCS#11/TLS", "plane": "trust", "status": "verified", "throughput_mbps": 310},
    {"id": "e3", "source": "vault-hsm-01", "target": "core-spine-01", "protocol": "TPM-2.0", "plane": "trust", "status": "verified", "throughput_mbps": 280},
    {"id": "e4", "source": "edge-gw-01", "target": "core-spine-01", "protocol": "mTLS 1.3", "plane": "control", "status": "verified", "throughput_mbps": 4800},
    {"id": "e5", "source": "core-spine-01", "target": "k8s-ctrl-01", "protocol": "BGP-EVPN", "plane": "control", "status": "verified", "throughput_mbps": 3200},
    {"id": "e6", "source": "core-spine-01", "target": "worker-ml-04", "protocol": "mTLS 1.3", "plane": "data", "status": "verified", "throughput_mbps": 9600},
    {"id": "e7", "source": "core-spine-01", "target": "nvme-san-02", "protocol": "NVMe-oF", "plane": "data", "status": "verified", "throughput_mbps": 12400},
    {"id": "e8", "source": "k8s-ctrl-01", "target": "worker-ml-04", "protocol": "SPIFFE/gRPC", "plane": "control", "status": "verified", "throughput_mbps": 1150},
]


class ShadowRackEngine:
    def __init__(self) -> None:
        self.scenario = "baseline"
        self.nodes: Dict[str, dict] = {n["id"]: copy.deepcopy(n) for n in BASE_NODES}
        self.edges: List[dict] = copy.deepcopy(BASE_EDGES)

    def apply_scenario(self, scenario: str) -> TelemetrySnapshot:
        self.scenario = scenario
        self.nodes = {n["id"]: copy.deepcopy(n) for n in BASE_NODES}
        self.edges = copy.deepcopy(BASE_EDGES)

        if scenario == "identity_conflict":
            node = self.nodes["worker-ml-04"]
            node["status"] = "critical"
            node["drift_score"] = 92
            node["mac"] = "02:42:ac:11:03:2c [CONFLICT: APP-01-CLONE]"
            node["anomaly_note"] = (
                "Registered APP-01 identity conflicts with observed APP-01-CLONE attributes. "
                "The conflict is disputed, not established impersonation."
            )
            next(edge for edge in self.edges if edge["id"] == "e8")["status"] = "drift"

        elif scenario == "unexpected_database":
            node = self.nodes["worker-ml-04"]
            node["status"] = "critical"
            node["drift_score"] = 88
            node["anomaly_note"] = (
                "DB-01 communication to an unregistered external destination exceeds "
                "the declared database peer profile."
            )
            db_edge = next(edge for edge in self.edges if edge["id"] == "e6")
            db_edge["status"] = "critical"
            db_edge["protocol"] = "DB/TCP 5432 [UNEXPECTED]"

        elif scenario == "privilege_misuse":
            node = self.nodes["worker-ml-04"]
            node["status"] = "critical"
            node["drift_score"] = 86
            node["anomaly_note"] = (
                "Restricted application service identity attempted administrative activity "
                "outside the declared privilege profile."
            )
            next(edge for edge in self.edges if edge["id"] == "e8")["status"] = "drift"

        elif scenario == "mac_spoof":
            self.nodes["edge-gw-01"]["status"] = "critical"
            self.nodes["edge-gw-01"]["drift_score"] = 94
            self.nodes["edge-gw-01"]["drift_history"] = [11, 14, 19, 38, 67, 89, 94, 94]
            self.nodes["edge-gw-01"]["mac"] = "02:42:ac:11:01:fe [DUP: de:ad:be:ef:01:fe]"
            self.nodes["edge-gw-01"]["anomaly_note"] = "L2 ARP/MAC collision detected on VLAN-104 ingress interface; SVID binding contested."
            self.nodes["core-spine-01"]["status"] = "drift"
            self.nodes["core-spine-01"]["drift_score"] = 58
            self.nodes["core-spine-01"]["anomaly_note"] = "Elevated BGP-EVPN route flap rate triggered by upstream edge-gw-01."
            for e in self.edges:
                if e["id"] == "e4":
                    e["status"] = "critical"
                elif e["id"] == "e1":
                    e["status"] = "drift"

        elif scenario == "egress_violation":
            self.nodes["worker-ml-04"]["status"] = "critical"
            self.nodes["worker-ml-04"]["drift_score"] = 91
            self.nodes["worker-ml-04"]["drift_history"] = [14, 16, 22, 49, 78, 88, 91, 91]
            self.nodes["worker-ml-04"]["egress_kbps"] = 14920.8
            self.nodes["worker-ml-04"]["anomaly_note"] = "Unauthorized outbound TLS socket to unattested ASN 185.220.101.4:443 bypassing envoy-gw."
            self.nodes["k8s-ctrl-01"]["status"] = "drift"
            self.nodes["k8s-ctrl-01"]["drift_score"] = 47
            self.nodes["k8s-ctrl-01"]["anomaly_note"] = "Anomalous pod token introspection burst from worker-ml-04."
            for e in self.edges:
                if e["id"] == "e6":
                    e["status"] = "critical"
                    e["protocol"] = "EGRESS:443 [!]"
                elif e["id"] == "e8":
                    e["status"] = "drift"

        elif scenario == "pcr_drift":
            self.nodes["vault-hsm-01"]["status"] = "critical"
            self.nodes["vault-hsm-01"]["drift_score"] = 97
            self.nodes["vault-hsm-01"]["drift_history"] = [6, 6, 7, 42, 85, 97, 97, 97]
            self.nodes["vault-hsm-01"]["pcr7"] = "0000deadbeef9912c4a81f70e3b29d4108fa77c2"
            self.nodes["vault-hsm-01"]["anomaly_note"] = "TPM 2.0 PCR-7 SecureBoot policy digest mismatch against golden manifest."
            self.nodes["spire-ca-01"]["status"] = "drift"
            self.nodes["spire-ca-01"]["drift_score"] = 63
            self.nodes["spire-ca-01"]["anomaly_note"] = "Upstream PKCS#11 signing key attestation paused pending HSM PCR verification."
            for e in self.edges:
                if e["id"] in ("e2", "e3"):
                    e["status"] = "critical"

        return self.snapshot()

    def remediate_node(self, node_id: str, action: str) -> TelemetrySnapshot:
        if node_id not in self.nodes:
            return self.snapshot()

        node = self.nodes[node_id]
        base = next(b for b in BASE_NODES if b["id"] == node_id)

        if action == "rotate_svid":
            new_hash = hashlib.sha256(f"{node_id}:{datetime.now(timezone.utc).isoformat()}".encode()).hexdigest()
            node["svid_serial"] = f"{new_hash[:4]}:{new_hash[4:8]}:{new_hash[8:12]}:{new_hash[12:16]}"
            node["drift_score"] = max(4, node["drift_score"] - 25)
            if node["status"] == "drift":
                node["status"] = "verified"
                node["anomaly_note"] = None
        else:
            # quarantine_reattest or block_socket restores golden state
            self.nodes[node_id] = copy.deepcopy(base)
            new_hash = hashlib.sha256(f"reattest:{node_id}:{datetime.now(timezone.utc).isoformat()}".encode()).hexdigest()
            self.nodes[node_id]["svid_serial"] = f"{new_hash[:4]}:{new_hash[4:8]}:{new_hash[8:12]}:{new_hash[12:16]}"

        # Reconcile edge statuses
        for edge in self.edges:
            s_stat = self.nodes[edge["source"]]["status"]
            t_stat = self.nodes[edge["target"]]["status"]
            if "critical" in (s_stat, t_stat):
                edge["status"] = "critical"
            elif "drift" in (s_stat, t_stat):
                edge["status"] = "drift"
            else:
                edge["status"] = "verified"
                if edge["id"] == "e6":
                    edge["protocol"] = "mTLS 1.3"

        return self.snapshot()

    def compute_merkle_root(self) -> str:
        leaves = []
        for nid in sorted(self.nodes.keys()):
            n = self.nodes[nid]
            payload = f"{n['id']}|{n['svid_serial']}|{n['pcr7']}|{n['status']}".encode("utf-8")
            leaves.append(hashlib.sha256(payload).hexdigest())

        while len(leaves) > 1:
            if len(leaves) % 2 == 1:
                leaves.append(leaves[-1])
            next_level = []
            for i in range(0, len(leaves), 2):
                combined = (leaves[i] + leaves[i + 1]).encode("utf-8")
                next_level.append(hashlib.sha256(combined).hexdigest())
            leaves = next_level

        return f"0x{leaves[0][:16]}...{leaves[0][-8:]}"

    def snapshot(self) -> TelemetrySnapshot:
        node_list = [AssetNode(**self.nodes[k]) for k in self.nodes]
        edge_list = [TopologyEdge(**e) for e in self.edges]
        verified = sum(1 for n in node_list if n.status == "verified")
        drift = sum(1 for n in node_list if n.status == "drift")
        critical = sum(1 for n in node_list if n.status == "critical")
        total_egress = round(sum(n.egress_kbps for n in node_list) / 1000.0, 2)

        return TelemetrySnapshot(
            scenario=self.scenario,
            merkle_root=self.compute_merkle_root(),
            verified_count=verified,
            drift_count=drift,
            critical_count=critical,
            total_egress_gbps=total_egress,
            timestamp_utc=datetime.now(timezone.utc).isoformat(),
            nodes=node_list,
            edges=edge_list,
        )
