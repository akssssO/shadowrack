from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from engine import ShadowRackEngine
from models import TelemetrySnapshot

app = FastAPI(
    title="ShadowRack Cryptographic Provenance API",
    version="1.0.0",
    description="Deterministic fault-injection & SPIFFE/TPM 2.0 attestation telemetry backend.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = ShadowRackEngine()

class RemediationRequest(BaseModel):
    action: str = "quarantine_reattest"

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "shadowrack-engine"}

@app.get("/api/state", response_model=TelemetrySnapshot)
def get_state():
    return engine.snapshot()

@app.post("/api/scenarios/{scenario_id}", response_model=TelemetrySnapshot)
def set_scenario(scenario_id: str):
    if scenario_id not in (
        "baseline",
        "identity_conflict",
        "unexpected_database",
        "privilege_misuse",
        "pcr_drift",
        "mac_spoof",
        "egress_violation",
    ):
        raise HTTPException(status_code=400, detail="Unsupported deterministic scenario")
    return engine.apply_scenario(scenario_id)

@app.post("/api/assets/{node_id}/remediate", response_model=TelemetrySnapshot)
def remediate_asset(node_id: str, body: RemediationRequest):
    if node_id not in engine.nodes:
        raise HTTPException(status_code=404, detail="Asset node not found")
    return engine.remediate_node(node_id, body.action)
