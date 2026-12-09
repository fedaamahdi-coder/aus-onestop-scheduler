import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { ExtraHelper, ORIENTATION_SLOTS, WOW_SLOTS, WorkspaceState } from '../types';
import { computeMemberHours } from '../utils/scheduler';
import {
  downloadHeadExcel,
  downloadHeadPdf,
  downloadJsonWorkspace,
  downloadMembersExcel,
  downloadMembersPdf,
  downloadSplitZip,
} from '../utils/exportImport';

interface Props {
  workspace: WorkspaceState;
  onUpdateWorkspace: (next: WorkspaceState) => void;
  onImportFile: (file: File) => void;
}

export const HoursExportView: React.FC<Props> = ({
  workspace,
  onUpdateWorkspace,
  onImportFile,
}) => {
  const [exName, setExName] = useState('');
  const [exAusId, setExAusId] = useState('');
  const [exHours, setExHours] = useState('');
  const [exOt, setExOt] = useState('0');
  const [exNotes, setExNotes] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const oHours = useMemo(
    () => computeMemberHours(workspace.members, workspace.orientationSchedule, ORIENTATION_SLOTS),
    [workspace.members, workspace.orientationSchedule]
  );

  const wHours = useMemo(
    () => computeMemberHours(workspace.members, workspace.wowSchedule, WOW_SLOTS),
    [workspace.members, workspace.wowSchedule]
  );

  const updateMemberOT = (id: string, field: 'orientationOT' | 'wowOT', val: number) => {
    onUpdateWorkspace({
      ...workspace,
      members: workspace.members.map((m) =>
        m.id === id ? { ...m, [field]: Math.max(0, val) } : m
      ),
    });
  };

  const addExtraHelper = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim() || !exAusId.trim()) return;
    const item: ExtraHelper = {
      id: `ex-${Date.now()}`,
      name: exName.trim(),
      ausId: exAusId.trim(),
      hours: Math.max(0, Number(exHours) || 0),
      ot: Math.max(0, Number(exOt) || 0),
      notes: exNotes.trim(),
    };
    onUpdateWorkspace({
      ...workspace,
      extraHelpers: [...workspace.extraHelpers, item],
    });
    setExName('');
    setExAusId('');
    setExHours('');
    setExOt('0');
    setExNotes('');
  };

  const removeExtraHelper = (id: string) => {
    onUpdateWorkspace({
      ...workspace,
      extraHelpers: workspace.extraHelpers.filter((h) => h.id !== id),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Export Package Panel */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Export Schedules (Head vs. Members Folders)</h2>
            <p className="panel-desc">
              Download everything in one <strong>.ZIP</strong> containing two separate folders:{' '}
              <code className="mono">Head/</code> (includes AUS IDs, Hours, OT, Extra Helpers &
              editable JSON backup) and <code className="mono">Members/</code> (clean shift
              schedules only—no hours, no OT, no AUS IDs).
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              onClick={() => downloadSplitZip(workspace)}
            >
              <Archive size={15} />
              Download Split ZIP (Head/ + Members/)
            </button>
            <button className="btn" onClick={() => fileRef.current?.click()}>
              <Upload size={15} />
              Re-Upload Saved File
            </button>
            <input
              ref={fileRef}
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
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 14,
          }}
        >
          {/* Members Folder Card */}
          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: 14,
              background: 'var(--surface-alt)',
            }}
          >
            <h3 style={{ fontSize: 14.5, marginBottom: 4 }}>Members/ Folder (Share with Team)</h3>
            <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', margin: '0 0 12px' }}>
              Names and shift times only. Hours, OT, and AUS IDs are excluded.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-sm" onClick={() => downloadMembersPdf(workspace)}>
                <FileText size={14} />
                Members PDF
              </button>
              <button className="btn btn-sm" onClick={() => downloadMembersExcel(workspace)}>
                <FileSpreadsheet size={14} />
                Members Excel
              </button>
            </div>
          </div>

          {/* Head Folder Card */}
          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: 14,
              background: 'var(--surface-alt)',
            }}
          >
            <h3 style={{ fontSize: 14.5, marginBottom: 4 }}>Head/ Folder (Payroll & Backup)</h3>
            <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', margin: '0 0 12px' }}>
              Includes AUS IDs, Hours, OT, Extra Helpers, and embedded workspace state for re-editing later.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-sm" onClick={() => downloadHeadPdf(workspace)}>
                <Download size={14} />
                Head PDF
              </button>
              <button className="btn btn-sm" onClick={() => downloadHeadExcel(workspace)}>
                <FileSpreadsheet size={14} />
                Head Excel
              </button>
              <button className="btn btn-sm" onClick={() => downloadJsonWorkspace(workspace)}>
                <FileJson size={14} />
                Workspace JSON
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Head-Only 2-Week Hours & OT Table */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Head Hours & Overtime Summary (2-Week Totals)</h2>
            <p className="panel-desc">
              Edit manual Overtime (OT) hours below. Only exported in the Head folder.
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>AUS ID</th>
                <th>Orientation Hrs</th>
                <th>Orientation OT</th>
                <th>WoW Hrs</th>
                <th>WoW OT</th>
                <th>Total Hrs</th>
                <th>Total w/ OT</th>
              </tr>
            </thead>
            <tbody>
              {workspace.members.map((m) => {
                const oh = oHours[m.id] ?? 0;
                const wh = wHours[m.id] ?? 0;
                const reg = Number((oh + wh).toFixed(2));
                const grand = Number((reg + m.orientationOT + m.wowOT).toFixed(2));
                return (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 600 }}>{m.name}</td>
                    <td className="mono">{m.ausId}</td>
                    <td className="mono">{oh}</td>
                    <td>
                      <input
                        className="input mono"
                        type="number"
                        min={0}
                        step={0.5}
                        style={{ width: 80, padding: '4px 6px' }}
                        value={m.orientationOT}
                        onChange={(e) =>
                          updateMemberOT(m.id, 'orientationOT', Number(e.target.value) || 0)
                        }
                      />
                    </td>
                    <td className="mono">{wh}</td>
                    <td>
                      <input
                        className="input mono"
                        type="number"
                        min={0}
                        step={0.5}
                        style={{ width: 80, padding: '4px 6px' }}
                        value={m.wowOT}
                        onChange={(e) =>
                          updateMemberOT(m.id, 'wowOT', Number(e.target.value) || 0)
                        }
                      />
                    </td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {reg}
                    </td>
                    <td className="mono" style={{ fontWeight: 700, color: 'var(--accent-dark)' }}>
                      {grand}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Extra / Non-OneStop Helpers */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Extra / Guest Helpers (Non-One Stop Members)</h2>
            <p className="panel-desc">
              Log hours for external students who helped out during Orientation or Week of Welcome
              (included in Head Edition payroll exports).
            </p>
          </div>
        </div>

        <form
          onSubmit={addExtraHelper}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: 8,
            marginBottom: 14,
          }}
        >
          <input
            className="input"
            placeholder="Helper Name"
            value={exName}
            onChange={(e) => setExName(e.target.value)}
            required
          />
          <input
            className="input mono"
            placeholder="AUS ID"
            value={exAusId}
            onChange={(e) => setExAusId(e.target.value)}
            required
          />
          <input
            className="input mono"
            type="number"
            min={0}
            step={0.5}
            placeholder="Hours"
            value={exHours}
            onChange={(e) => setExHours(e.target.value)}
            required
          />
          <input
            className="input mono"
            type="number"
            min={0}
            step={0.5}
            placeholder="OT (default 0)"
            value={exOt}
            onChange={(e) => setExOt(e.target.value)}
          />
          <input
            className="input"
            placeholder="Notes (optional)"
            value={exNotes}
            onChange={(e) => setExNotes(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Plus size={14} />
            Add Helper
          </button>
        </form>

        {workspace.extraHelpers.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>AUS ID</th>
                  <th>Hours</th>
                  <th>OT</th>
                  <th>Total w/ OT</th>
                  <th>Notes</th>
                  <th style={{ width: 60 }}></th>
                </tr>
              </thead>
              <tbody>
                {workspace.extraHelpers.map((ex) => (
                  <tr key={ex.id}>
                    <td style={{ fontWeight: 600 }}>{ex.name}</td>
                    <td className="mono">{ex.ausId}</td>
                    <td className="mono">{ex.hours}</td>
                    <td className="mono">{ex.ot}</td>
                    <td className="mono" style={{ fontWeight: 700 }}>
                      {Number((ex.hours + ex.ot).toFixed(2))}
                    </td>
                    <td>{ex.notes || '—'}</td>
                    <td>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => removeExtraHelper(ex.id)}
                        title="Remove helper"
                      >
                        <Trash2 size={14} color="#B42318" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
