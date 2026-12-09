import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  RefreshCw,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  CellKey,
  DAYS,
  DAY_LABELS,
  ORIENTATION_SLOTS,
  WOW_SLOTS,
  WorkspaceState,
} from '../types';
import {
  autoFillOrientationWeek,
  autoFillWowWeek,
  computeMemberHours,
  isMemberBusy,
  makeCellKey,
} from '../utils/scheduler';

interface Props {
  workspace: WorkspaceState;
  onUpdateWorkspace: (next: WorkspaceState) => void;
}

export const ScheduleEditorView: React.FC<Props> = ({
  workspace,
  onUpdateWorkspace,
}) => {
  const [activeWeek, setActiveWeek] = useState<'orientation' | 'wow'>('orientation');
  const [swapMode, setSwapMode] = useState(false);
  const [swapFirstCell, setSwapFirstCell] = useState<CellKey | null>(null);
  const [editingCell, setEditingCell] = useState<CellKey | null>(null);

  const slots = activeWeek === 'orientation' ? ORIENTATION_SLOTS : WOW_SLOTS;
  const dates = activeWeek === 'orientation' ? workspace.orientationDates : workspace.wowDates;
  const schedule =
    activeWeek === 'orientation' ? workspace.orientationSchedule : workspace.wowSchedule;

  const memberMap = useMemo(
    () => new Map(workspace.members.map((m) => [m.id, m])),
    [workspace.members]
  );

  const weekHours = useMemo(
    () => computeMemberHours(workspace.members, schedule, slots),
    [workspace.members, schedule, slots]
  );

  const avgHours = useMemo(() => {
    if (workspace.members.length === 0) return 0;
    const sum = Object.values(weekHours).reduce((a, b) => a + b, 0);
    return Number((sum / workspace.members.length).toFixed(2));
  }, [weekHours, workspace.members.length]);

  const setWeekSchedule = (nextGrid: WorkspaceState['orientationSchedule']) => {
    if (activeWeek === 'orientation') {
      onUpdateWorkspace({ ...workspace, orientationSchedule: nextGrid });
    } else {
      onUpdateWorkspace({ ...workspace, wowSchedule: nextGrid });
    }
  };

  const handleAutoFill = () => {
    if (activeWeek === 'orientation') {
      const generated = autoFillOrientationWeek(workspace.members, workspace.minPerShift);
      onUpdateWorkspace({ ...workspace, orientationSchedule: generated });
    } else {
      const generated = autoFillWowWeek(workspace.members, workspace.minPerShift);
      onUpdateWorkspace({ ...workspace, wowSchedule: generated });
    }
  };

  const handleClearWeek = () => {
    setWeekSchedule({});
  };

  const handleCellClick = (cellKey: CellKey) => {
    if (swapMode) {
      if (!swapFirstCell) {
        setSwapFirstCell(cellKey);
      } else if (swapFirstCell === cellKey) {
        setSwapFirstCell(null);
      } else {
        const next = { ...schedule };
        const a = next[swapFirstCell] ?? [];
        const b = next[cellKey] ?? [];
        next[swapFirstCell] = b;
        next[cellKey] = a;
        setWeekSchedule(next);
        setSwapFirstCell(null);
      }
      return;
    }
    setEditingCell(cellKey);
  };

  const toggleAssignInEditingCell = (memberId: string) => {
    if (!editingCell) return;
    const current = schedule[editingCell] ?? [];
    const nextList = current.includes(memberId)
      ? current.filter((id) => id !== memberId)
      : [...current, memberId];
    setWeekSchedule({ ...schedule, [editingCell]: nextList });
  };

  const editingSlotMeta = useMemo(() => {
    if (!editingCell) return null;
    const [day, slotId] = editingCell.split('_') as [keyof typeof DAY_LABELS, string];
    const slot = slots.find((s) => s.id === slotId);
    return slot ? { day: DAY_LABELS[day], date: dates[day], slot } : null;
  }, [editingCell, slots, dates]);

  return (
    <div className="split-layout-wide">
      {/* Main Schedule Grid */}
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="panel-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="panel-title">
              {activeWeek === 'orientation'
                ? 'Orientation Week Schedule (1-Hour Back-to-Back Slots)'
                : 'Week of Welcome Schedule (1h 15m Class-Aligned Slots)'}
            </h2>
            <p className="panel-desc">
              Click any cell to replace a sick member, assign a cover (even if unbalanced), or
              override conflicts. Target: {workspace.minPerShift}+ per shift (soft minimum).
            </p>
          </div>

          <div className="nav-tabs">
            <button
              className={`nav-tab ${activeWeek === 'orientation' ? 'active' : ''}`}
              onClick={() => {
                setActiveWeek('orientation');
                setSwapFirstCell(null);
              }}
            >
              Orientation Week
            </button>
            <button
              className={`nav-tab ${activeWeek === 'wow' ? 'active' : ''}`}
              onClick={() => {
                setActiveWeek('wow');
                setSwapFirstCell(null);
              }}
            >
              Week of Welcome
            </button>
          </div>
        </div>

        {/* Action Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary"
            onClick={handleAutoFill}
            disabled={workspace.members.length === 0}
          >
            <RefreshCw size={14} />
            Auto-Fill Fair Schedule
          </button>

          <button
            className={`btn ${swapMode ? 'btn-primary' : ''}`}
            onClick={() => {
              setSwapMode((v) => !v);
              setSwapFirstCell(null);
            }}
          >
            <ArrowLeftRight size={14} />
            {swapMode ? 'Exit Swap Mode' : 'Swap Two Shifts'}
          </button>

          <button className="btn btn-danger" onClick={handleClearWeek}>
            <Trash2 size={14} />
            Clear Week
          </button>
        </div>

        {swapMode && (
          <div className="banner banner-accent">
            <span>
              <strong>Swap Mode Active:</strong>{' '}
              {swapFirstCell
                ? 'Now click the second shift cell to swap their assigned teams.'
                : 'Click the first shift cell you want to swap.'}
            </span>
            {swapFirstCell && (
              <button className="btn btn-sm" onClick={() => setSwapFirstCell(null)}>
                Cancel Selection
              </button>
            )}
          </div>
        )}

        {/* Timetable */}
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th className="accent-th" style={{ width: 165 }}>
                  Time / Day
                </th>
                {DAYS.map((d) => (
                  <th key={d} className="accent-th">
                    {DAY_LABELS[d]} ({dates[d]})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slots.map((slot, idx) => {
                const showGroupHeader =
                  activeWeek === 'orientation' &&
                  slot.shiftGroup &&
                  (idx === 0 || slots[idx - 1].shiftGroup !== slot.shiftGroup);

                return (
                  <React.Fragment key={slot.id}>
                    {showGroupHeader && (
                      <tr>
                        <td
                          colSpan={5}
                          style={{
                            background: 'var(--accent-tint)',
                            fontWeight: 700,
                            fontSize: 12,
                            color: 'var(--accent-dark)',
                            padding: '6px 12px',
                          }}
                        >
                          {slot.shiftGroup}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="mono" style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                        {slot.label}
                      </td>
                      {DAYS.map((day) => {
                        const cellKey = makeCellKey(day, slot.id);
                        const assignedIds = schedule[cellKey] ?? [];
                        const isUnderstaffed =
                          assignedIds.length > 0 && assignedIds.length < workspace.minPerShift;
                        const isEmpty = assignedIds.length === 0;
                        const isSwapSelected = swapFirstCell === cellKey;

                        return (
                          <td
                            key={day}
                            onClick={() => handleCellClick(cellKey)}
                            className={`shift-cell ${isSwapSelected ? 'swap-selected' : ''} ${
                              isEmpty ? 'empty-slot' : isUnderstaffed ? 'understaffed' : ''
                            }`}
                          >
                            <div className="chip-list">
                              {assignedIds.length === 0 ? (
                                <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                                  + Assign
                                </span>
                              ) : (
                                assignedIds.map((id) => {
                                  const m = memberMap.get(id);
                                  if (!m) return null;
                                  const hasConflict = isMemberBusy(m, activeWeek, cellKey);
                                  return (
                                    <span
                                      key={id}
                                      className={`member-chip ${hasConflict ? 'conflict' : ''}`}
                                      title={
                                        hasConflict
                                          ? `${m.name} is marked BUSY during this slot (manual override)`
                                          : m.name
                                      }
                                    >
                                      {hasConflict && <AlertTriangle size={11} />}
                                      {m.name}
                                    </span>
                                  );
                                })
                              )}
                            </div>
                            {isUnderstaffed && (
                              <div
                                style={{
                                  fontSize: 11,
                                  color: 'var(--warn)',
                                  marginTop: 4,
                                  fontWeight: 500,
                                }}
                              >
                                Below target ({assignedIds.length}/{workspace.minPerShift})
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Sidebar: Live Fairness & Hours Tracker */}
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <h3 style={{ fontSize: 15, marginBottom: 2 }}>
            {activeWeek === 'orientation' ? 'Orientation Week' : 'Week of Welcome'} Hours
          </h3>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--ink-muted)' }}>
            Live Head view. Team average: <strong className="mono">{avgHours}h</strong>. Unbalanced
            sick covers are allowed.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {workspace.members.map((m) => {
            const hrs = weekHours[m.id] ?? 0;
            const diff = Number((hrs - avgHours).toFixed(2));
            const cap =
              activeWeek === 'orientation' ? m.orientationMaxHours : m.wowMaxHours;
            return (
              <div
                key={m.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '8px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{m.name}</div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    {m.ausId}
                    {cap !== null ? ` · cap ${cap}h` : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="mono" style={{ fontWeight: 600, fontSize: 13.5 }}>
                    {hrs}h
                  </div>
                  {Math.abs(diff) >= 1.5 ? (
                    <span className="badge badge-warn">
                      {diff > 0 ? `+${diff}h` : `${diff}h`}
                    </span>
                  ) : (
                    <span className="badge badge-ok">Balanced</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shift Cell Override / Sick Cover Modal */}
      {editingCell && editingSlotMeta && (
        <div className="modal-backdrop" onClick={() => setEditingCell(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <h3 style={{ fontSize: 17 }}>
                  {editingSlotMeta.day} ({editingSlotMeta.date})
                </h3>
                <div className="mono" style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  {editingSlotMeta.slot.label} ({editingSlotMeta.slot.durationHours}h)
                </div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingCell(null)}>
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 0 }}>
              Click any member to assign or remove them. Removing a sick member and assigning a
              cover will not force payback hours.
            </p>

            {/* Available Members */}
            <h4 style={{ fontSize: 12, textTransform: 'uppercase', color: 'var(--ok)', marginBottom: 8 }}>
              Available for This Shift
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
              {workspace.members
                .filter((m) => !isMemberBusy(m, activeWeek, editingCell))
                .map((m) => {
                  const assigned = (schedule[editingCell] ?? []).includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => toggleAssignInEditingCell(m.id)}
                      className="btn"
                      style={{
                        justifyContent: 'space-between',
                        background: assigned ? 'var(--accent-tint)' : 'var(--surface)',
                        borderColor: assigned ? 'var(--accent)' : 'var(--border)',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <UserPlus size={14} color={assigned ? '#A3422B' : '#5C574F'} />
                        <strong>{m.name}</strong>
                        <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                          ({weekHours[m.id] ?? 0}h this week)
                        </span>
                      </span>
                      <span className={`badge ${assigned ? 'badge-ok' : 'badge-neutral'}`}>
                        {assigned ? 'Assigned' : 'Add'}
                      </span>
                    </button>
                  );
                })}
            </div>

            {/* Busy Members (Manual Override Allowed) */}
            {workspace.members.some((m) => isMemberBusy(m, activeWeek, editingCell)) && (
              <>
                <h4 style={{ fontSize: 12, textTransform: 'uppercase', color: 'var(--danger)', marginBottom: 8 }}>
                  Marked Busy (Override Allowed)
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {workspace.members
                    .filter((m) => isMemberBusy(m, activeWeek, editingCell))
                    .map((m) => {
                      const assigned = (schedule[editingCell] ?? []).includes(m.id);
                      return (
                        <button
                          key={m.id}
                          onClick={() => toggleAssignInEditingCell(m.id)}
                          className="btn"
                          style={{
                            justifyContent: 'space-between',
                            background: assigned ? 'var(--danger-tint)' : 'var(--surface-alt)',
                            borderColor: assigned ? 'var(--danger)' : 'var(--border)',
                          }}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <AlertTriangle size={14} color="#B42318" />
                            <span>{m.name}</span>
                            <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                              ({weekHours[m.id] ?? 0}h)
                            </span>
                          </span>
                          <span className={`badge ${assigned ? 'badge-danger' : 'badge-neutral'}`}>
                            {assigned ? 'Overridden' : 'Override'}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
