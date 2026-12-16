import React from 'react';
import {
  Activity,
  ChevronsLeft,
  ChevronsRight,
  Cpu,
  Fingerprint,
  Layers,
  Network,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { PlaneType, ScenarioId, WorkspaceView } from '../types';

interface LeftRailProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeView: WorkspaceView;
  onSelectView: (v: WorkspaceView) => void;
  scenario: ScenarioId;
  onSelectScenario: (s: ScenarioId) => void;
  visiblePlanes: Record<PlaneType, boolean>;
  onTogglePlane: (p: PlaneType) => void;
  onOpenPalette: () => void;
}

const NAV_ITEMS: { id: WorkspaceView; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Infrastructure Overview', icon: <Activity size={16} /> },
  { id: 'topology', label: 'Infrastructure Topology', icon: <Network size={16} /> },
  { id: 'registry', label: 'Asset Identity Registry', icon: <Fingerprint size={16} /> },
  { id: 'behaviour', label: 'Behavioural Intelligence', icon: <Activity size={16} /> },
  { id: 'relationships', label: 'Relationship Intelligence', icon: <Network size={16} /> },
  { id: 'investigations', label: 'Investigations & Agents', icon: <ShieldAlert size={16} /> },
  { id: 'firmware', label: 'Firmware & Supply Trust', icon: <Cpu size={16} /> },
  { id: 'laboratory', label: 'Security Posture Lab', icon: <ShieldAlert size={16} /> },
  { id: 'demonstration', label: 'Guided Demonstration', icon: <Activity size={16} /> },
  { id: 'reports', label: 'Reports & Audit', icon: <Layers size={16} /> },
];

const SCENARIOS: { id: ScenarioId; label: string; tag: string }[] = [
  { id: 'baseline', label: 'Nominal Baseline', tag: 'OK' },
  { id: 'identity_conflict', label: 'Identity Conflict', tag: 'ID' },
  { id: 'unexpected_database', label: 'Unexpected Database', tag: 'NET' },
  { id: 'privilege_misuse', label: 'Privilege Misuse', tag: 'IAM' },
  { id: 'pcr_drift', label: 'Firmware PCR Drift', tag: 'TPM' },
];

export const LeftRail: React.FC<LeftRailProps> = ({
  collapsed,
  onToggleCollapse,
  activeView,
  onSelectView,
  scenario,
  onSelectScenario,
  visiblePlanes,
  onTogglePlane,
  onOpenPalette,
}) => {
  return (
    <aside className={`left-rail ${collapsed ? 'collapsed' : ''}`}>
      <div className="rail-brand">
        <div className="brand-mark">
          <span className="brand-dot" />
          {!collapsed && <span className="brand-title">SHADOWRACK</span>}
        </div>
        <button
          className="icon-btn"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand Rail' : 'Collapse Rail'}
        >
          {collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
        </button>
      </div>

      <button className="palette-trigger" onClick={onOpenPalette} title="Command Palette (⌘K)">
        <Search size={14} />
        {!collapsed && (
          <>
            <span>Jump to asset...</span>
            <kbd>⌘K</kbd>
          </>
        )}
      </button>

      <div className="rail-section">
        {!collapsed && <div className="rail-label">OBSERVABILITY</div>}
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`rail-item ${activeView === item.id ? 'active' : ''}`}
            onClick={() => onSelectView(item.id)}
            title={item.label}
          >
            {item.icon}
            {!collapsed && <span>{item.label}</span>}
          </button>
        ))}
      </div>

      <div className="rail-section">
        {!collapsed && <div className="rail-label">FAULT INJECTION</div>}
        {SCENARIOS.map((sc) => (
          <button
            key={sc.id}
            className={`rail-item scenario ${scenario === sc.id ? 'active-scenario' : ''}`}
            onClick={() => onSelectScenario(sc.id)}
            title={sc.label}
          >
            <Activity size={14} />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">{sc.label}</span>
                <span className="tag-pill">{sc.tag}</span>
              </>
            )}
          </button>
        ))}
      </div>

      <div className="rail-section">
        {!collapsed && <div className="rail-label">MESH PLANES</div>}
        {(['trust', 'control', 'data'] as PlaneType[]).map((plane) => (
          <button
            key={plane}
            className={`rail-item plane ${visiblePlanes[plane] ? 'plane-on' : 'plane-off'}`}
            onClick={() => onTogglePlane(plane)}
            title={`Toggle ${plane} plane`}
          >
            <Layers size={14} />
            {!collapsed && (
              <>
                <span className="capitalize">{plane} Plane</span>
                <span className={`plane-dot ${visiblePlanes[plane] ? 'on' : ''}`} />
              </>
            )}
          </button>
        ))}
      </div>
    </aside>
  );
};
