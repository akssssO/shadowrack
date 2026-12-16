import React, { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';
import { fetchInitialState, remediateAsset, triggerScenario } from './api/shadowrackClient';
import { CommandPalette } from './components/CommandPalette';
import { InspectorDrawer } from './components/InspectorDrawer';
import { LeftRail } from './components/LeftRail';
import { RegistryViews } from './components/RegistryViews';
import { TimeRail } from './components/TimeRail';
import { TopologyCanvas } from './components/TopologyCanvas';
import { ProductViews } from './components/ProductViews';
import { buildLocalSnapshot } from './data/mockTopology';
import { PlaneType, ScenarioId, TelemetrySnapshot, WorkspaceView } from './types';

export default function App() {
  const [snapshot, setSnapshot] = useState<TelemetrySnapshot>(() => buildLocalSnapshot('baseline'));
  const [liveApi, setLiveApi] = useState(false);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [activeView, setActiveView] = useState<WorkspaceView>('overview');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [tracePulse, setTracePulse] = useState(false);
  const [tick, setTick] = useState(21);
  const [playing, setPlaying] = useState(false);
  const [visiblePlanes, setVisiblePlanes] = useState<Record<PlaneType, boolean>>({
    trust: true,
    control: true,
    data: true,
  });

  useEffect(() => {
    fetchInitialState().then((res) => {
      setSnapshot(res.snapshot);
      setLiveApi(res.liveApi);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setSelectedNodeId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setTick((t) => (t + 1) % 24);
    }, 900);
    return () => window.clearInterval(id);
  }, [playing]);

  const handleScenario = async (s: ScenarioId) => {
    const res = await triggerScenario(s);
    setSnapshot(res.snapshot);
    setLiveApi(res.liveApi);
  };

  const handleRemediate = async (
    nodeId: string,
    action: 'quarantine_reattest' | 'rotate_svid' | 'block_socket'
  ) => {
    const res = await remediateAsset(snapshot, nodeId, action);
    setSnapshot(res.snapshot);
    setLiveApi(res.liveApi);
  };

  const handleTrace = () => {
    setTracePulse(true);
    window.setTimeout(() => setTracePulse(false), 2400);
  };

  const handleReset = () => {
    setSnapshot(buildLocalSnapshot('baseline'));
    setSelectedNodeId(null);
  };

  const selectedNode = snapshot.nodes.find((n) => n.id === selectedNodeId) || null;

  return (
    <div className="app-shell">
      <LeftRail
        collapsed={railCollapsed}
        onToggleCollapse={() => setRailCollapsed((c) => !c)}
        activeView={activeView}
        onSelectView={setActiveView}
        scenario={snapshot.scenario}
        onSelectScenario={handleScenario}
        visiblePlanes={visiblePlanes}
        onTogglePlane={(p) => setVisiblePlanes((prev) => ({ ...prev, [p]: !prev[p] }))}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <main className="workspace-main">
        <header className="top-hud">
          <div className="hud-metrics">
            <div className="metric">
              <span className="m-label">{liveApi ? 'MERKLE ROOT' : 'LOCAL STATE FINGERPRINT'}</span>
              <code className="m-val lavender-text">{snapshot.merkle_root}</code>
            </div>
            <div className="metric">
              <span className="m-label">VERIFIED</span>
              <span className="m-val text-mint">{snapshot.verified_count}</span>
            </div>
            <div className="metric">
              <span className="m-label">DRIFT</span>
              <span className="m-val text-amber">{snapshot.drift_count}</span>
            </div>
            <div className="metric">
              <span className="m-label">CRITICAL</span>
              <span className="m-val text-crimson">{snapshot.critical_count}</span>
            </div>
            <div className="metric">
              <span className="m-label">EGRESS</span>
              <span className="m-val">{snapshot.total_egress_gbps} Gbps</span>
            </div>
          </div>

          <div className="hud-actions">
            <span className={`api-badge ${liveApi ? 'online' : 'local'}`}>
              {liveApi ? 'API: FASTAPI LIVE' : 'ENGINE: LOCAL DETERMINISTIC'}
            </span>
            <button className="trace-btn" onClick={handleTrace}>
              <Zap size={13} /> Simulate Trace
            </button>
          </div>
        </header>

        {activeView === 'topology' ? (
          <TopologyCanvas
            nodes={snapshot.nodes}
            edges={snapshot.edges}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            visiblePlanes={visiblePlanes}
            tracePulse={tracePulse}
          />
        ) : activeView === 'registry' || activeView === 'firmware' ? (
          <RegistryViews
            view={activeView}
            nodes={snapshot.nodes}
            onSelectNode={setSelectedNodeId}
          />
        ) : (
          <ProductViews
            view={activeView}
            snapshot={snapshot}
            onSelectNode={setSelectedNodeId}
            onSelectView={setActiveView}
            onSelectScenario={handleScenario}
            onReset={handleReset}
          />
        )}

        <TimeRail
          tick={tick}
          onChangeTick={setTick}
          playing={playing}
          onTogglePlay={() => setPlaying((p) => !p)}
          hasAlert={snapshot.critical_count > 0}
        />
      </main>

      <InspectorDrawer
        node={selectedNode}
        onClose={() => setSelectedNodeId(null)}
        onRemediate={handleRemediate}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        nodes={snapshot.nodes}
        onSelectNode={setSelectedNodeId}
        onSelectScenario={handleScenario}
      />
    </div>
  );
}
