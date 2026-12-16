import React from 'react';
import { RefreshCw, ShieldCheck, ShieldOff, X } from 'lucide-react';
import { AssetNode } from '../types';

interface InspectorDrawerProps {
  node: AssetNode | null;
  onClose: () => void;
  onRemediate: (nodeId: string, action: 'quarantine_reattest' | 'rotate_svid' | 'block_socket') => void;
}

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  node,
  onClose,
  onRemediate,
}) => {
  if (!node) return null;

  const pcrMatch = node.pcr7 === node.expected_pcr7;
  const maxSpark = Math.max(...node.drift_history, 100);
  const points = node.drift_history
    .map((val, idx) => {
      const x = (idx / (node.drift_history.length - 1)) * 280;
      const y = 44 - (val / maxSpark) * 38;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <aside className="inspector-drawer">
      <div className="drawer-header">
        <div>
          <div className="drawer-eyebrow">ASSET PROVENANCE INSPECTOR</div>
          <h2 className="drawer-title">{node.name}</h2>
        </div>
        <button className="icon-btn" onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      {node.anomaly_note && (
        <div className={`anomaly-banner ${node.status}`}>
          <strong>ACTIVE FINDING:</strong> {node.anomaly_note}
        </div>
      )}

      <div className="drawer-section">
        <div className="section-heading">SPIFFE WORKLOAD IDENTITY</div>
        <div className="kv-row">
          <span>SVID URI</span>
          <code className="mono-wrap">{node.spiffe_id}</code>
        </div>
        <div className="kv-row">
          <span>X.509 Serial</span>
          <code>{node.svid_serial}</code>
        </div>
        <div className="kv-row">
          <span>IPv4 / L2 MAC</span>
          <code>
            {node.ip} · {node.mac}
          </code>
        </div>
      </div>

      <div className="drawer-section">
        <div className="section-heading">TPM 2.0 FIRMWARE ATTESTATION</div>
        <div className="kv-row">
          <span>PCR-0 (BIOS)</span>
          <code className="digest">{node.pcr0}</code>
        </div>
        <div className="kv-row">
          <span>PCR-7 (Policy)</span>
          <code className={`digest ${pcrMatch ? 'text-mint' : 'text-crimson'}`}>
            {node.pcr7}
          </code>
        </div>
      </div>

      <div className="drawer-section">
        <div className="section-heading">
          <span>BEHAVIOURAL DRIFT INDEX</span>
          <span className="lavender-text">{node.drift_score} / 100</span>
        </div>
        <svg viewBox="0 0 280 48" className="sparkline">
          <polyline
            fill="none"
            stroke={node.status === 'critical' ? '#F43F5E' : '#C4B5FD'}
            strokeWidth="2"
            points={points}
          />
        </svg>
      </div>

      <div className="drawer-actions">
        <button
          className="btn-primary-lavender"
          onClick={() => onRemediate(node.id, 'quarantine_reattest')}
        >
          <ShieldCheck size={14} /> Quarantine & Re-Attest
        </button>
        <div className="btn-row">
          <button
            className="btn-ghost"
            onClick={() => onRemediate(node.id, 'rotate_svid')}
          >
            <RefreshCw size={13} /> Rotate SVID
          </button>
          <button
            className="btn-ghost danger"
            onClick={() => onRemediate(node.id, 'block_socket')}
          >
            <ShieldOff size={13} /> Block Socket
          </button>
        </div>
      </div>
    </aside>
  );
};
