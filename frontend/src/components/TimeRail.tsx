import React from 'react';
import { Pause, Play } from 'lucide-react';

interface TimeRailProps {
  tick: number;
  onChangeTick: (t: number) => void;
  playing: boolean;
  onTogglePlay: () => void;
  hasAlert: boolean;
}

const WAVEFORM = [12, 14, 13, 18, 15, 14, 22, 19, 16, 14, 15, 29, 44, 21, 16, 14, 13, 17, 68, 84, 32, 19, 15, 14];

export const TimeRail: React.FC<TimeRailProps> = ({
  tick,
  onChangeTick,
  playing,
  onTogglePlay,
  hasAlert,
}) => {
  const hour = String(tick).padStart(2, '0');

  return (
    <footer className="time-rail">
      <button className="play-btn" onClick={onTogglePlay} title="Replay Telemetry Stream">
        {playing ? <Pause size={13} /> : <Play size={13} />}
      </button>

      <span className="time-readout">{hour}:00 UTC</span>

      <div className="waveform-bars">
        {WAVEFORM.map((h, idx) => {
          const active = idx === tick;
          const spiked = h > 50 || (hasAlert && idx >= 18);
          return (
            <div
              key={idx}
              className={`bar ${active ? 'active' : ''} ${spiked ? 'spiked' : ''}`}
              style={{ height: `${Math.max(18, h)}%` }}
              onClick={() => onChangeTick(idx)}
            />
          );
        })}
      </div>

      <input
        type="range"
        min={0}
        max={23}
        value={tick}
        onChange={(e) => onChangeTick(Number(e.target.value))}
        className="scrubber"
      />
    </footer>
  );
};
