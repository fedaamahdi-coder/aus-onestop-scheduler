import React, { useRef } from 'react';
import {
  ArrowRight,
  Download,
  FileSpreadsheet,
  Grid,
  Upload,
  Users,
} from 'lucide-react';
import { DAYS, DAY_LABELS, WorkspaceState } from '../types';
import { SAMPLE_CSV_TEMPLATE } from '../utils/csv';

interface Props {
  workspace: WorkspaceState;
  onUpdateWorkspace: (next: WorkspaceState) => void;
  onGoToTeam: () => void;
  onLoadSample: () => void;
  onImportFile: (file: File) => void;
}

export const GuideSetupView: React.FC<Props> = ({
  workspace,
  onUpdateWorkspace,
  onGoToTeam,
  onLoadSample,
  onImportFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const downloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'AUS_OneStop_Schedule_Template.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Intro & Pre-Upload Instructions */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h1 style={{ fontSize: 22, marginBottom: 6 }}>
              Before You Upload Anything: How to Input Member Schedules
            </h1>
            <p className="panel-desc">
              This tool runs 100% locally in your browser with no server or login. Every member is
              saved by <strong>Name</strong> and <strong>AUS ID</strong>. Because students often
              send blurry or inconsistent screenshots, raw unformatted schedule pastes are not
              accepted. Instead, use either of the two supported methods below:
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn" onClick={onLoadSample}>
              <Users size={15} />
              Load Sample Roster
            </button>
            <button
              className="btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={15} />
              Resume Saved File (.json / .xlsx / Head .pdf)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.xlsx,.xls,.pdf"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportFile(f);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 16,
            marginTop: 8,
          }}
        >
          {/* Method 1 */}
          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: 16,
              background: 'var(--surface-alt)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Grid size={18} color="#C85A3F" />
              <h3 style={{ fontSize: 15 }}>Method 1: Interactive Time-Block Grid</h3>
            </div>
            <p style={{ margin: '0 0 10px', color: 'var(--ink-muted)', fontSize: 13 }}>
              Best when members send low-quality screenshots or messy photos of their Banner/AUS
              timetables.
            </p>
            <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <li>Add each member with their <strong>Name</strong> and <strong>AUS ID</strong>.</li>
              <li>Click their <strong>Week of Welcome</strong> class blocks (1h 15m AUS slots) to mark them busy.</li>
              <li>Optionally block off any <strong>Orientation Week</strong> unavailability (e.g., training) or set a max-hour cap.</li>
            </ol>
          </div>

          {/* Method 2 */}
          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: 16,
              background: 'var(--surface-alt)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <FileSpreadsheet size={18} color="#C85A3F" />
              <h3 style={{ fontSize: 15 }}>Method 2: Structured CSV Upload or Paste</h3>
            </div>
            <p style={{ margin: '0 0 10px', color: 'var(--ink-muted)', fontSize: 13 }}>
              Best when you want to bulk-import the whole team at once. Must include the exact header:
            </p>
            <pre
              className="mono"
              style={{
                margin: '0 0 10px',
                padding: '8px 10px',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: 11.5,
                overflowX: 'auto',
              }}
            >
              Name,AUS_ID,Day,Start,End,Notes{'\n'}
              Marina,b00090004,Mon,09:30,10:45,Class Piano I{'\n'}
              Suhaib,b00090002,Tue,09:30,10:45,Prog Languages
            </pre>
            <button className="btn btn-sm" onClick={downloadSampleCsv}>
              <Download size={14} />
              Download Sample CSV Template
            </button>
          </div>
        </div>
      </div>

      {/* Semester & Week Settings */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Semester & Operating Dates</h2>
            <p className="panel-desc">
              All days run 8:00 AM – 5:00 PM (Mon–Thu). Orientation Week uses 1-hour back-to-back
              slots; Week of Welcome uses 1h 15m AUS class-aligned slots.
            </p>
          </div>
          <button className="btn btn-primary" onClick={onGoToTeam}>
            Continue to Team & Availability
            <ArrowRight size={15} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 16,
          }}
        >
          <div className="field">
            <label>Semester Label</label>
            <input
              className="input"
              value={workspace.semesterLabel}
              onChange={(e) =>
                onUpdateWorkspace({ ...workspace, semesterLabel: e.target.value })
              }
              placeholder="e.g. Fall 2026"
            />
          </div>

          <div className="field">
            <label>Target People Per Shift (Soft Min)</label>
            <input
              className="input mono"
              type="number"
              min={1}
              max={6}
              value={workspace.minPerShift}
              onChange={(e) =>
                onUpdateWorkspace({
                  ...workspace,
                  minPerShift: Math.max(1, Number(e.target.value) || 2),
                })
              }
            />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 16,
            marginTop: 16,
          }}
        >
          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: 14,
            }}
          >
            <h4 style={{ fontSize: 13, marginBottom: 10 }}>Orientation Week Dates (Week 1)</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {DAYS.map((d) => (
                <div className="field" key={d}>
                  <label>{DAY_LABELS[d].slice(0, 3)}</label>
                  <input
                    className="input mono"
                    value={workspace.orientationDates[d]}
                    onChange={(e) =>
                      onUpdateWorkspace({
                        ...workspace,
                        orientationDates: {
                          ...workspace.orientationDates,
                          [d]: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: 14,
            }}
          >
            <h4 style={{ fontSize: 13, marginBottom: 10 }}>Week of Welcome Dates (Week 2)</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {DAYS.map((d) => (
                <div className="field" key={d}>
                  <label>{DAY_LABELS[d].slice(0, 3)}</label>
                  <input
                    className="input mono"
                    value={workspace.wowDates[d]}
                    onChange={(e) =>
                      onUpdateWorkspace({
                        ...workspace,
                        wowDates: {
                          ...workspace.wowDates,
                          [d]: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
