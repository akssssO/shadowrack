import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { AssetNode, ScenarioId } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  nodes: AssetNode[];
  onSelectNode: (id: string) => void;
  onSelectScenario: (s: ScenarioId) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  nodes,
  onSelectNode,
  onSelectScenario,
}) => {
  const [query, setQuery] = useState('');
  if (!open) return null;

  const q = query.toLowerCase();
  const filteredNodes = nodes.filter(
    (n) => n.name.toLowerCase().includes(q) || n.role.toLowerCase().includes(q) || n.ip.includes(q)
  );

  return (
    <div className="palette-backdrop" onClick={onClose}>
      <div className="palette-modal" onClick={(e) => e.stopPropagation()}>
        <div className="palette-input-row">
          <Search size={15} className="lavender-text" />
          <input
            autoFocus
            placeholder="Search node hostname, IP, SPIFFE ID, or fault scenario..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd onClick={onClose}>ESC</kbd>
        </div>

        <div className="palette-list">
          <div className="palette-group">INFRASTRUCTURE ASSETS</div>
          {filteredNodes.map((n) => (
            <button
              key={n.id}
              className="palette-row"
              onClick={() => {
                onSelectNode(n.id);
                onClose();
              }}
            >
              <span>{n.name}</span>
              <span className="muted">
                {n.ip} · {n.role}
              </span>
            </button>
          ))}

          <div className="palette-group">DETERMINISTIC SCENARIOS</div>
          {(
            [
              ['baseline', 'Restore Nominal Baseline'],
              ['identity_conflict', 'Inject APP-01 Identity Conflict'],
              ['unexpected_database', 'Inject Unexpected Database Communication'],
              ['privilege_misuse', 'Inject Privilege Misuse'],
              ['pcr_drift', 'Inject TPM 2.0 PCR-7 Firmware Drift'],
            ] as [ScenarioId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              className="palette-row"
              onClick={() => {
                onSelectScenario(id);
                onClose();
              }}
            >
              <span>{label}</span>
              <span className="lavender-text">{id}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
