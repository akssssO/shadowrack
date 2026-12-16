import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Network,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { ScenarioId, TelemetrySnapshot, WorkspaceView } from '../types';

interface ProductViewsProps {
  view: WorkspaceView;
  snapshot: TelemetrySnapshot;
  onSelectNode: (id: string) => void;
  onSelectView: (view: WorkspaceView) => void;
  onSelectScenario: (scenario: ScenarioId) => void;
  onReset: () => void;
}

const LABS = [
  ['LAB-001', 'Weak infrastructure administration access', 'High', 'MGMT-01', 'Default administrative route has not been independently constrained.'],
  ['LAB-002', 'Insecure asset registration', 'High', 'Identity Registry', 'Registration data does not by itself establish hardware provenance.'],
  ['LAB-003', 'Excessive management privileges', 'High', 'APP-01', 'The service identity can attempt operations outside its declared role.'],
  ['LAB-004', 'Missing API authorisation', 'Medium', 'Management API', 'Management endpoints do not enforce a complete decision for every action.'],
  ['LAB-005', 'Inadequate configuration audit logging', 'Medium', 'Audit Plane', 'Configuration changes lack a complete attributable record.'],
] as const;

function downloadCsv(name: string, rows: string[][]) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export const ProductViews: React.FC<ProductViewsProps> = ({
  view,
  snapshot,
  onSelectNode,
  onSelectView,
  onSelectScenario,
  onReset,
}) => {
  const [labAssessed, setLabAssessed] = useState(false);
  const [demoStep, setDemoStep] = useState(0);
  const activeNodes = snapshot.nodes;
  const risky = activeNodes.filter((n) => n.status !== 'verified');
  const scenarioLabel = snapshot.scenario.replace(/_/g, ' ');

  const demoSteps = [
    ['Overview', 'Review the current infrastructure trust distribution.'],
    ['Topology', 'Select an asset and inspect the infrastructure relationship context.'],
    ['Identity conflict', 'Introduce APP-01-CLONE and compare it with APP-01.'],
    ['Behaviour', 'Inspect the deviation record and supporting rule threshold.'],
    ['Network', 'Review the unexpected database communication relationship.'],
    ['Risk', 'Correlate the privilege event with criticality and dependencies.'],
    ['Firmware', 'Compare the approved and observed firmware measurements.'],
    ['Report', 'Export a current-state investigation report.'],
  ];

  const navigateDemo = (step: number) => {
    const next = Math.max(0, Math.min(demoSteps.length - 1, step));
    setDemoStep(next);
    if (next === 2) onSelectScenario('identity_conflict');
    if (next === 4) onSelectScenario('unexpected_database');
    if (next === 5) onSelectScenario('privilege_misuse');
    if (next === 6) onSelectScenario('pcr_drift');
  };

  const exportAssets = () => downloadCsv('shadowrack-assets.csv', [
    ['Asset ID', 'Hostname', 'IP', 'Role', 'Trust', 'Behaviour', 'Risk'],
    ...activeNodes.map((n) => [n.id, n.name, n.ip, n.role, n.status, n.status, String(n.drift_score)]),
  ]);

  const exportIncidents = () => downloadCsv('shadowrack-events.csv', [
    ['Timestamp', 'Asset', 'Scenario', 'Classification', 'Evidence'],
    [snapshot.timestamp_utc, risky.map((n) => n.id).join('; '), snapshot.scenario, 'Policy deviation', 'Deterministic simulation event'],
  ]);

  if (view === 'overview') {
    return (
      <section className="product-view overview-view">
        <div className="view-heading">
          <div><span className="eyebrow">OPERATIONAL STATE</span><h1>Infrastructure overview</h1></div>
          <span className={`scenario-badge ${snapshot.scenario !== 'baseline' ? 'active' : ''}`}>Scenario: {scenarioLabel}</span>
        </div>
        <div className="metric-grid">
          {[
            ['Registered assets', activeNodes.length, 'total'],
            ['Trusted assets', activeNodes.filter((n) => n.status === 'verified').length, 'sage'],
            ['Behavioural review', risky.length, 'amber'],
            ['Critical findings', snapshot.critical_count, 'burgundy'],
          ].map(([label, value, tone]) => (
            <article className={`metric-card ${tone}`} key={String(label)}>
              <span>{label}</span><strong>{value}</strong>
            </article>
          ))}
        </div>
        <div className="overview-grid">
          <article className="panel">
            <div className="panel-heading"><span>Infrastructure trust</span><small>Current simulation</small></div>
            <div className="trust-bar">
              {activeNodes.map((n) => <button key={n.id} className={`trust-segment ${n.status}`} title={n.name} onClick={() => onSelectNode(n.id)} />)}
            </div>
            <div className="legend-row"><span><i className="dot sage" />Verified {snapshot.verified_count}</span><span><i className="dot amber" />Review {snapshot.drift_count}</span><span><i className="dot burgundy" />Risk {snapshot.critical_count}</span></div>
          </article>
          <article className="panel">
            <div className="panel-heading"><span>Recent events</span><small>Deterministic record</small></div>
            {snapshot.timestamp_utc && <div className="event-row"><time>{snapshot.timestamp_utc.slice(11, 19)} UTC</time><div><strong>{snapshot.scenario === 'baseline' ? 'Baseline restored' : `${scenarioLabel} injected`}</strong><p>{risky.length ? `${risky.length} assets require review.` : 'No active deviation.'}</p></div></div>}
          </article>
        </div>
        <div className="panel investigation-panel">
          <div className="panel-heading"><span>Investigation queue</span><small>{risky.length} open</small></div>
          {risky.length ? risky.map((n) => (
            <button className="finding-row" key={n.id} onClick={() => onSelectNode(n.id)}>
              <AlertTriangle size={15} /><div><strong>{n.name}</strong><p>{n.anomaly_note || 'Behavioural deviation requires review.'}</p></div><span>{n.status}</span>
            </button>
          )) : <div className="empty-state"><CheckCircle2 size={18} />Baseline state: no active policy deviations.</div>}
        </div>
      </section>
    );
  }

  if (view === 'behaviour') {
    return (
      <section className="product-view ledger-view">
        <div className="view-heading"><div><span className="eyebrow">EXPECTED VS OBSERVED</span><h1>Behavioural intelligence</h1></div></div>
        <div className="rule-strip"><span>Rule threshold</span><strong>Unexpected peer</strong><code>NO APPROVED PEER MATCH</code><span>Confidence</span><strong>High</strong></div>
        <div className="data-table">
          <div className="table-row table-head"><span>Asset</span><span>Declared behaviour</span><span>Observed behaviour</span><span>Deviation</span><span>Severity</span></div>
          {activeNodes.map((n) => (
            <button className="table-row" key={n.id} onClick={() => onSelectNode(n.id)}>
              <strong>{n.name}</strong><span>{n.role}</span><span>{n.anomaly_note || 'Within declared profile'}</span><span>{n.status === 'verified' ? 'None established' : 'Profile mismatch'}</span><span className={`severity ${n.status}`}>{n.status}</span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (view === 'relationships') {
    return (
      <section className="product-view ledger-view">
        <div className="view-heading"><div><span className="eyebrow">COMMUNICATION RECORDS</span><h1>Network relationship intelligence</h1></div><button className="secondary-button" onClick={() => onSelectView('topology')}><Network size={14} />Open topology</button></div>
        <div className="data-table relationship-table">
          <div className="table-row table-head"><span>Source</span><span>Destination</span><span>Protocol / port</span><span>Profile status</span><span>Risk</span></div>
          {snapshot.edges.map((e) => (
            <button className="table-row" key={e.id} onClick={() => onSelectNode(e.source)}>
              <strong>{e.source}</strong><strong>{e.target}</strong><span>{e.protocol}</span><span>{e.status === 'verified' ? 'Approved relationship' : 'Unexpected / review'}</span><span className={`severity ${e.status}`}>{e.status}</span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (view === 'investigations') {
    return (
      <section className="product-view">
        <div className="view-heading"><div><span className="eyebrow">CORRELATED FINDINGS</span><h1>Infrastructure investigations</h1></div></div>
        <div className="investigation-layout">
          <article className="panel timeline-panel"><div className="panel-heading"><span>Event timeline</span></div>
            {activeNodes.filter((n) => n.status !== 'verified').map((n, i) => <div className="timeline-row" key={n.id}><time>0{i + 1}:0{i * 7}:00</time><div><strong>{n.name}</strong><p>{n.anomaly_note || 'Policy deviation observed in simulation.'}</p></div></div>)}
            {!risky.length && <div className="empty-state">No active investigation findings.</div>}
          </article>
          <article className="panel agent-panel"><div className="panel-heading"><span>Specialist analytical agents</span></div>
            {[
              ['Asset Identity Agent', 'Registered and observed identity comparison'],
              ['Behaviour Analysis Agent', 'Declared profile versus observed activity'],
              ['Network Relationship Agent', 'Approved peer and destination comparison'],
              ['Firmware Provenance Agent', 'Recorded firmware versus observed measurement'],
              ['Infrastructure Risk Agent', 'Criticality, privilege and dependency correlation'],
              ['Incident Investigation Agent', 'Finding correlation and timeline reconstruction'],
            ].map(([name, purpose]) => <div className="agent-row" key={name}><span className="agent-icon"><ShieldCheck size={14} /></span><div><strong>{name}</strong><p>{purpose}</p></div><span className="agent-status">Rule-based</span></div>)}
          </article>
        </div>
      </section>
    );
  }

  if (view === 'laboratory') {
    return (
      <section className="product-view laboratory-view">
        <div className="view-heading"><div><span className="eyebrow">SECURITY POSTURE LABORATORY</span><h1>Lab assessments</h1></div><button className="primary-button" onClick={() => setLabAssessed(true)}><Play size={14} />Run LAB-001–005</button></div>
        <div className="lab-table">
          {LABS.map(([id, title, severity, component, evidence]) => (
            <article className="lab-row" key={id}><div><span className="lab-id">{id}</span><strong>{title}</strong></div><span className={`severity ${severity === 'High' ? 'critical' : 'drift'}`}>{severity}</span><div><small>Affected component</small><strong>{component}</strong></div><p>{labAssessed ? evidence : 'Assessment pending. Run the deterministic laboratory to store findings.'}</p></article>
          ))}
        </div>
      </section>
    );
  }

  if (view === 'demonstration') {
    return (
      <section className="product-view demonstration-view">
        <div className="view-heading"><div><span className="eyebrow">GUIDED DEMONSTRATION</span><h1>Investigate the infrastructure</h1></div><button className="secondary-button" onClick={() => { setDemoStep(0); onReset(); }}><RotateCcw size={14} />Reset</button></div>
        <div className="demo-layout"><div className="demo-progress">{demoSteps.map((step, i) => <button key={step[0]} className={i === demoStep ? 'active' : i < demoStep ? 'complete' : ''} onClick={() => navigateDemo(i)}><span>{String(i + 1).padStart(2, '0')}</span>{step[0]}</button>)}</div>
          <article className="demo-card"><span className="eyebrow">STEP {demoStep + 1} OF {demoSteps.length}</span><h2>{demoSteps[demoStep][0]}</h2><p>{demoSteps[demoStep][1]}</p><div className="demo-actions"><button className="secondary-button" disabled={demoStep === 0} onClick={() => navigateDemo(demoStep - 1)}>Previous</button><button className="primary-button" onClick={() => navigateDemo(demoStep + 1)}>{demoStep === demoSteps.length - 1 ? 'Finish' : 'Next'}</button></div></article>
        </div>
      </section>
    );
  }

  if (view === 'reports') {
    return (
      <section className="product-view reports-view">
        <div className="view-heading"><div><span className="eyebrow">REPORTING & AUDIT HISTORY</span><h1>Investigation reports</h1></div></div>
        <div className="report-grid"><article className="panel"><FileText size={20} /><h2>Current investigation report</h2><p>Generated from the active deterministic state: affected assets, discrepancies, relationships, scenario evidence and explicit uncertainties.</p><button className="primary-button" onClick={() => downloadText('shadowrack-investigation.txt', `SHADOWRACK INVESTIGATION REPORT\nTimestamp: ${snapshot.timestamp_utc}\nScenario: ${snapshot.scenario}\nAffected assets: ${risky.map((n) => n.name).join('; ') || 'None'}\nAssessment: Observed policy deviation; this evidence does not independently establish compromise.\nMissing information: Hardware-backed attestation and real network telemetry are not available in this simulation.`)}><Download size={14} />Export text report</button></article>
          <article className="panel"><Download size={20} /><h2>Structured exports</h2><p>Download the current asset register or simulated event record.</p><div className="export-actions"><button className="secondary-button" onClick={exportAssets}>CSV asset register</button><button className="secondary-button" onClick={exportIncidents}>CSV incident events</button></div></article></div>
      </section>
    );
  }

  return null;
};
