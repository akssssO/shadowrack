import React from 'react';
import { AssetNode } from '../types';

interface RegistryViewsProps {
  view: 'registry' | 'firmware';
  nodes: AssetNode[];
  onSelectNode: (id: string) => void;
}

export const RegistryViews: React.FC<RegistryViewsProps> = ({
  view,
  nodes,
  onSelectNode,
}) => {
  return (
    <div className="ledger-container">
      <div className="ledger-header">
        <h2>
          {view === 'registry' && 'SPIFFE / X.509 Workload Identity Ledger'}
          {view === 'firmware' && 'TPM 2.0 Hardware PCR Attestation Matrix'}
        </h2>
        <p>Click any row to inspect cryptographic chain and trigger automated remediation.</p>
      </div>

      <table className="hairline-table">
        <thead>
          <tr>
            <th>ASSET</th>
            <th>PLANE</th>
            <th>{view === 'firmware' ? 'PCR-7 MEASUREMENT' : 'SVID SERIAL'}</th>
            <th>DRIFT SCORE</th>
            <th>STATUS</th>
          </tr>
        </thead>
        <tbody>
          {nodes.map((n) => (
            <tr key={n.id} onClick={() => onSelectNode(n.id)}>
              <td>
                <strong>{n.name}</strong>
                <div className="sub">{n.ip}</div>
              </td>
              <td className="uppercase">{n.plane}</td>
              <td>
                <code>
                  {view === 'firmware' ? n.pcr7 : n.svid_serial}
                </code>
              </td>
              <td>{n.drift_score} / 100</td>
              <td>
                <span className={`status-pill ${n.status}`}>{n.status.toUpperCase()}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
