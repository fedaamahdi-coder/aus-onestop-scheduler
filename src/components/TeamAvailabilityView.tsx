import React, { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CellKey,
  DAYS,
  DAY_LABELS,
  Member,
  ORIENTATION_SLOTS,
  WOW_SLOTS,
  WorkspaceState,
} from '../types';
import { makeCellKey } from '../utils/scheduler';
import { parseMembersCsv } from '../utils/csv';

interface Props {
  workspace: WorkspaceState;
  onUpdateWorkspace: (next: WorkspaceState) => void;
}

export const TeamAvailabilityView: React.FC<Props> = ({
  workspace,
  onUpdateWorkspace,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    workspace.members[0]?.id ?? ''
  );
  const [gridWeek, setGridWeek] = useState<'wow' | 'orientation'>('wow');
  const [newName, setNewName] = useState('');
  const [newAusId, setNewAusId] = useState('');
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvError, setCsvError] = useState('');
  const [csvWarnings, setCsvWarnings] = useState<string[]>([]);
  const csvFileRef = useRef<HTMLInputElement>(null);

  const selectedMember =
    workspace.members.find((m) => m.id === selectedId) ?? workspace.members[0];

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    const ausId = newAusId.trim();
    if (!name || !ausId) return;

    const created: Member = {
      id: `m-${Date.now()}`,
      name,
      ausId,
      wowBusy: [],
      orientationBusy: [],
      orientationMaxHours: null,
      wowMaxHours: null,
      orientationOT: 0,
      wowOT: 0,
      notes: '',
    };
    onUpdateWorkspace({
      ...workspace,
      members: [...workspace.members, created],
    });
    setSelectedId(created.id);
    setNewName('');
    setNewAusId('');
  };

  const updateMember = (id: string, patch: Partial<Member>) => {
    onUpdateWorkspace({
      ...workspace,
      members: workspace.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const deleteMember = (id: string) => {
    const remaining = workspace.members.filter((m) => m.id !== id);
    // Also remove from schedules
    const cleanSchedule = (sched: WorkspaceState['orientationSchedule']) => {
      const next: WorkspaceState['orientationSchedule'] = {};
      for (const [k, list] of Object.entries(sched)) {
        next[k] = list.filter((mid) => mid !== id);
      }
      return next;
    };
    onUpdateWorkspace({
      ...workspace,
      members: remaining,
      orientationSchedule: cleanSchedule(workspace.orientationSchedule),
      wowSchedule: cleanSchedule(workspace.wowSchedule),
    });
    if (selectedId === id) {
      setSelectedId(remaining[0]?.id ?? '');
    }
  };

  const toggleBusyCell = (cellKey: CellKey) => {
    if (!selectedMember) return;
    if (gridWeek === 'wow') {
      const exists = selectedMember.wowBusy.includes(cellKey);
      const nextBusy = exists
        ? selectedMember.wowBusy.filter((k) => k !== cellKey)
        : [...selectedMember.wowBusy, cellKey];
      updateMember(selectedMember.id, { wowBusy: nextBusy });
    } else {
      const exists = selectedMember.orientationBusy.includes(cellKey);
      const nextBusy = exists
        ? selectedMember.orientationBusy.filter((k) => k !== cellKey)
        : [...selectedMember.orientationBusy, cellKey];
      updateMember(selectedMember.id, { orientationBusy: nextBusy });
    }
  };

  const handleImportCsv = () => {
    setCsvError('');
    setCsvWarnings([]);
    try {
      const res = parseMembersCsv(csvText, workspace.members);
      onUpdateWorkspace({ ...workspace, members: res.members });
      setCsvWarnings(res.warnings);
      if (res.members.length > 0 && !selectedId) {
        setSelectedId(res.members[0].id);
      }
      if (res.warnings.length === 0) {
        setShowCsvModal(false);
        setCsvText('');
      }
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Failed to parse CSV.');
    }
  };

  const slots = gridWeek === 'wow' ? WOW_SLOTS : ORIENTATION_SLOTS;

  return (
    <div className="split-layout">
      {/* Left: Roster List & Add Member */}
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="panel-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="panel-title">One Stop Team ({workspace.members.length})</h2>
            <p className="panel-desc">Saved by Name & AUS ID.</p>
          </div>
          <button
            className="btn btn-sm"
            onClick={() => {
              setCsvError('');
              setCsvWarnings([]);
              setShowCsvModal(true);
            }}
          >
            <FileSpreadsheet size={14} />
            CSV Import
          </button>
        </div>

        <form onSubmit={handleAddMember} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input
              className="input"
              placeholder="Member Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
            <input
              className="input mono"
              placeholder="AUS ID (e.g. b000...)"
              value={newAusId}
              onChange={(e) => setNewAusId(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={14} />
            Add Member
          </button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {workspace.members.length === 0 && (
            <p style={{ fontSize: 13, color: 'var(--ink-muted)', margin: '8px 0' }}>
              No members yet. Add someone above or import a structured CSV.
            </p>
          )}
          {workspace.members.map((m) => {
            const active = selectedMember?.id === m.id;
            return (
              <div
                key={m.id}
                onClick={() => setSelectedId(m.id)}
                style={{
                  cursor: 'pointer',
                  padding: '9px 11px',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  background: active ? 'var(--accent-tint)' : 'var(--surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{m.name}</div>
                  <div className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    {m.ausId} · {m.wowBusy.length} busy WoW slots
                  </div>
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  title="Remove member"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMember(m.id);
                  }}
                >
                  <Trash2 size={14} color="#B42318" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Selected Member Details & Time-Block Grid */}
      <div className="panel">
        {!selectedMember ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--ink-muted)' }}>
            Select or add a team member on the left to edit their AUS ID, class blocks, and
            restrictions.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="panel-header" style={{ marginBottom: 0 }}>
              <div>
                <h2 className="panel-title">{selectedMember.name}</h2>
                <p className="panel-desc">
                  Click any time block below to toggle between <strong>Free</strong> and{' '}
                  <strong>Busy (Class / Unavailable)</strong>.
                </p>
              </div>
              <div className="nav-tabs">
                <button
                  className={`nav-tab ${gridWeek === 'wow' ? 'active' : ''}`}
                  onClick={() => setGridWeek('wow')}
                >
                  Week of Welcome (1h 15m)
                </button>
                <button
                  className={`nav-tab ${gridWeek === 'orientation' ? 'active' : ''}`}
                  onClick={() => setGridWeek('orientation')}
                >
                  Orientation Week (1h)
                </button>
              </div>
            </div>

            {/* Member Profile Controls */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: 12,
                padding: 12,
                background: 'var(--surface-alt)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              <div className="field">
                <label>Name</label>
                <input
                  className="input"
                  value={selectedMember.name}
                  onChange={(e) => updateMember(selectedMember.id, { name: e.target.value })}
                />
              </div>
              <div className="field">
                <label>AUS ID</label>
                <input
                  className="input mono"
                  value={selectedMember.ausId}
                  onChange={(e) => updateMember(selectedMember.id, { ausId: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Orient. Max Hrs (Optional)</label>
                <input
                  className="input mono"
                  type="number"
                  min={0}
                  step={1}
                  placeholder="No cap"
                  value={selectedMember.orientationMaxHours ?? ''}
                  onChange={(e) =>
                    updateMember(selectedMember.id, {
                      orientationMaxHours: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="field">
                <label>WoW Max Hrs (Optional)</label>
                <input
                  className="input mono"
                  type="number"
                  min={0}
                  step={0.25}
                  placeholder="No cap"
                  value={selectedMember.wowMaxHours ?? ''}
                  onChange={(e) =>
                    updateMember(selectedMember.id, {
                      wowMaxHours: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div className="field">
              <label>Restriction Notes (e.g. Thu Aug 27: cannot stay till 5 PM)</label>
              <input
                className="input"
                value={selectedMember.notes}
                placeholder="Optional note visible to the Head"
                onChange={(e) => updateMember(selectedMember.id, { notes: e.target.value })}
              />
            </div>

            {/* Interactive Time-Block Grid */}
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 170 }}>Time Block</th>
                    {DAYS.map((d) => (
                      <th key={d}>{DAY_LABELS[d]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {slots.map((slot) => (
                    <tr key={slot.id}>
                      <td className="mono" style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                        {slot.label}
                      </td>
                      {DAYS.map((day) => {
                        const cellKey = makeCellKey(day, slot.id);
                        const busy =
                          gridWeek === 'wow'
                            ? selectedMember.wowBusy.includes(cellKey)
                            : selectedMember.orientationBusy.includes(cellKey);
                        return (
                          <td
                            key={day}
                            className={`avail-cell ${busy ? 'busy' : 'free'}`}
                            onClick={() => toggleBusyCell(cellKey)}
                          >
                            {busy ? 'BUSY' : 'Free'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* CSV Import Modal */}
      {showCsvModal && (
        <div className="modal-backdrop" onClick={() => setShowCsvModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, marginBottom: 6 }}>Import Structured CSV</h3>
            <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 0 }}>
              Required columns: <code className="mono">Name,AUS_ID,Day,Start,End,Notes</code>.
              Raw unformatted schedule text is not accepted.
            </p>

            <div style={{ marginBottom: 10 }}>
              <button
                className="btn btn-sm"
                onClick={() => csvFileRef.current?.click()}
              >
                <Upload size={14} />
                Upload .csv File
              </button>
              <input
                ref={csvFileRef}
                type="file"
                accept=".csv,.txt"
                style={{ display: 'none' }}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setCsvText(await f.text());
                  e.target.value = '';
                }}
              />
            </div>

            <textarea
              className="textarea mono"
              rows={9}
              placeholder={`Name,AUS_ID,Day,Start,End,Notes\nMarina,b00090004,Mon,09:30,10:45,Class Piano I`}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
            />

            {csvError && (
              <div className="banner" style={{ marginTop: 10, background: 'var(--danger-tint)', color: 'var(--danger)', borderColor: '#E8B4AF' }}>
                {csvError}
              </div>
            )}

            {csvWarnings.length > 0 && (
              <div className="banner banner-warn" style={{ marginTop: 10, flexDirection: 'column', alignItems: 'flex-start' }}>
                <strong>Imported with warnings:</strong>
                <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                  {csvWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button className="btn" onClick={() => setShowCsvModal(false)}>
                Close
              </button>
              <button className="btn btn-primary" onClick={handleImportCsv}>
                Parse & Import CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
