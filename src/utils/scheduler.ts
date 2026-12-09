import {
  CellKey,
  DAYS,
  DayKey,
  Member,
  ORIENTATION_SLOTS,
  ScheduleGrid,
  TimeSlot,
  WOW_SLOTS,
  WorkspaceState,
} from '../types';

export function makeCellKey(day: DayKey, slotId: string): CellKey {
  return `${day}_${slotId}`;
}

export function isMemberBusy(
  member: Member,
  week: 'orientation' | 'wow',
  cellKey: CellKey
): boolean {
  return week === 'orientation'
    ? member.orientationBusy.includes(cellKey)
    : member.wowBusy.includes(cellKey);
}

export function computeMemberHours(
  members: Member[],
  schedule: ScheduleGrid,
  slots: TimeSlot[]
): Record<string, number> {
  const slotDur = new Map(slots.map((s) => [s.id, s.durationHours]));
  const totals: Record<string, number> = {};
  for (const m of members) totals[m.id] = 0;

  for (const [cellKey, assignedIds] of Object.entries(schedule)) {
    const slotId = cellKey.split('_')[1];
    const dur = slotDur.get(slotId) ?? 0;
    for (const id of assignedIds) {
      if (totals[id] !== undefined) {
        totals[id] = Number((totals[id] + dur).toFixed(2));
      }
    }
  }
  return totals;
}

/**
 * Auto-fills Orientation Week (1-hour slots) with:
 * - Soft minimum of `minPerShift` (default 2) per slot
 * - Respects `orientationBusy` and `orientationMaxHours`
 * - Strongly prefers contiguous / back-to-back shifts (e.g., 2–3 hrs straight)
 * - Balances total hours as fairly as possible
 */
export function autoFillOrientationWeek(
  members: Member[],
  minPerShift = 2
): ScheduleGrid {
  const grid: ScheduleGrid = {};
  const hours: Record<string, number> = {};
  for (const m of members) hours[m.id] = 0;

  for (const day of DAYS) {
    const dayAssignedCount: Record<string, number> = {};
    for (const m of members) dayAssignedCount[m.id] = 0;

    for (let sIdx = 0; sIdx < ORIENTATION_SLOTS.length; sIdx++) {
      const slot = ORIENTATION_SLOTS[sIdx];
      const key = makeCellKey(day, slot.id);
      const prevKey =
        sIdx > 0 ? makeCellKey(day, ORIENTATION_SLOTS[sIdx - 1].id) : null;
      const prevAssigned = prevKey ? grid[prevKey] ?? [] : [];

      const picked: string[] = [];

      for (let seat = 0; seat < minPerShift; seat++) {
        const candidates = members.filter((m) => {
          if (picked.includes(m.id)) return false;
          if (m.orientationBusy.includes(key)) return false;
          if (
            m.orientationMaxHours !== null &&
            hours[m.id] + slot.durationHours > m.orientationMaxHours
          ) {
            return false;
          }
          return true;
        });

        if (candidates.length === 0) break;

        candidates.sort((a, b) => {
          const scoreA = scoreOrientationCandidate(
            a,
            hours[a.id],
            prevAssigned.includes(a.id),
            dayAssignedCount[a.id]
          );
          const scoreB = scoreOrientationCandidate(
            b,
            hours[b.id],
            prevAssigned.includes(b.id),
            dayAssignedCount[b.id]
          );
          if (scoreA !== scoreB) return scoreA - scoreB;
          return a.name.localeCompare(b.name);
        });

        const chosen = candidates[0];
        picked.push(chosen.id);
        hours[chosen.id] = Number((hours[chosen.id] + slot.durationHours).toFixed(2));
        dayAssignedCount[chosen.id] += 1;
      }

      grid[key] = picked;
    }
  }

  return grid;
}

function scoreOrientationCandidate(
  _member: Member,
  totalHours: number,
  workedPrevSlot: boolean,
  hoursToday: number
): number {
  // Lower score = higher priority.
  // Primary driver: total hours (fairness).
  // Bonus for continuing a back-to-back block up to 3 consecutive hours.
  let score = totalHours * 2.0;

  if (workedPrevSlot && hoursToday < 3) {
    score -= 2.4; // Strong pull to finish 2–3 hours back-to-back
  } else if (workedPrevSlot && hoursToday >= 3) {
    score += 3.5; // Avoid exhausting someone beyond 3 straight hours if others are free
  } else if (hoursToday > 0) {
    score += 1.8; // Avoid split shifts on the same day when possible
  }

  return score;
}

/**
 * Auto-fills Week of Welcome (1h15m slots) with:
 * - Soft minimum of `minPerShift` (default 2) per slot
 * - Respects `wowBusy` (class schedule) and `wowMaxHours`
 * - Assigns most constrained slots first (fewest available members) so scarce slots get covered
 * - Balances total hours fairly across members
 */
export function autoFillWowWeek(
  members: Member[],
  minPerShift = 2
): ScheduleGrid {
  const grid: ScheduleGrid = {};
  const hours: Record<string, number> = {};
  for (const m of members) hours[m.id] = 0;

  // Build list of all slots with availability counts
  const allCells: { day: DayKey; slot: TimeSlot; key: CellKey; availCount: number }[] = [];
  for (const day of DAYS) {
    for (const slot of WOW_SLOTS) {
      const key = makeCellKey(day, slot.id);
      const availCount = members.filter((m) => !m.wowBusy.includes(key)).length;
      allCells.push({ day, slot, key, availCount });
      grid[key] = [];
    }
  }

  // Sort most-constrained cells first so tight slots don't get starved
  allCells.sort((a, b) => a.availCount - b.availCount);

  for (const cell of allCells) {
    const picked: string[] = [];
    for (let seat = 0; seat < minPerShift; seat++) {
      const candidates = members.filter((m) => {
        if (picked.includes(m.id)) return false;
        if (m.wowBusy.includes(cell.key)) return false;
        if (
          m.wowMaxHours !== null &&
          hours[m.id] + cell.slot.durationHours > m.wowMaxHours
        ) {
          return false;
        }
        return true;
      });

      if (candidates.length === 0) break;

      candidates.sort((a, b) => {
        if (hours[a.id] !== hours[b.id]) return hours[a.id] - hours[b.id];
        // Tie-breaker: prefer member with fewer total available slots overall
        const aBusy = a.wowBusy.length;
        const bBusy = b.wowBusy.length;
        if (aBusy !== bBusy) return bBusy - aBusy;
        return a.name.localeCompare(b.name);
      });

      const chosen = candidates[0];
      picked.push(chosen.id);
      hours[chosen.id] = Number((hours[chosen.id] + cell.slot.durationHours).toFixed(2));
    }
    grid[cell.key] = picked;
  }

  return grid;
}

export function createEmptyWorkspace(): WorkspaceState {
  return {
    version: 1,
    semesterLabel: 'Fall 2026',
    orientationDates: {
      Mon: 'Aug 17',
      Tue: 'Aug 18',
      Wed: 'Aug 19',
      Thu: 'Aug 20',
    },
    wowDates: {
      Mon: 'Aug 24',
      Tue: 'Aug 25',
      Wed: 'Aug 26',
      Thu: 'Aug 27',
    },
    minPerShift: 2,
    members: [],
    extraHelpers: [],
    orientationSchedule: {},
    wowSchedule: {},
    updatedAt: new Date().toISOString(),
  };
}

export function createSampleWorkspace(): WorkspaceState {
  const members: Member[] = [
    {
      id: 'm-fedaa',
      name: 'Fedaa',
      ausId: 'b00090001',
      wowBusy: ['Mon_w1', 'Mon_w2', 'Mon_w4', 'Mon_w5', 'Mon_w6', 'Wed_w1', 'Wed_w2', 'Wed_w4'],
      orientationBusy: [],
      orientationMaxHours: null,
      wowMaxHours: null,
      orientationOT: 1,
      wowOT: 2,
      notes: 'No classes on Tue/Thu',
    },
    {
      id: 'm-suhaib',
      name: 'Suhaib',
      ausId: 'b00090002',
      wowBusy: ['Mon_w1', 'Mon_w2', 'Mon_w3', 'Tue_w2', 'Tue_w3', 'Wed_w1', 'Wed_w2', 'Wed_w3', 'Wed_w5', 'Wed_w6', 'Thu_w2', 'Thu_w3'],
      orientationBusy: ['Mon_o2', 'Mon_o3', 'Mon_o4', 'Mon_o5', 'Mon_o6', 'Mon_o7'],
      orientationMaxHours: null,
      wowMaxHours: null,
      orientationOT: 1,
      wowOT: 3,
      notes: 'Orientation Week training mid-day on Mon',
    },
    {
      id: 'm-zineb',
      name: 'Zineb',
      ausId: 'b00090003',
      wowBusy: ['Mon_w2', 'Mon_w4', 'Tue_w2', 'Tue_w3', 'Tue_w5', 'Wed_w2', 'Wed_w4', 'Thu_w2', 'Thu_w3', 'Thu_w5'],
      orientationBusy: [],
      orientationMaxHours: null,
      wowMaxHours: null,
      orientationOT: 0,
      wowOT: 0,
      notes: '',
    },
    {
      id: 'm-marina',
      name: 'Marina',
      ausId: 'b00090004',
      wowBusy: ['Mon_w2', 'Mon_w3', 'Mon_w5', 'Mon_w6', 'Tue_w3', 'Tue_w4', 'Tue_w5', 'Wed_w2', 'Wed_w3', 'Thu_w3', 'Thu_w4', 'Thu_w5', 'Thu_w6'],
      orientationBusy: [],
      orientationMaxHours: 3,
      wowMaxHours: null,
      orientationOT: 0,
      wowOT: 0.5,
      notes: 'Only available 3 hrs in Orientation Week; Thu Aug 27 cannot stay till 5 PM',
    },
    {
      id: 'm-farah',
      name: 'Farah',
      ausId: 'b00090005',
      wowBusy: ['Mon_w4', 'Mon_w5', 'Tue_w3', 'Tue_w4', 'Tue_w5', 'Tue_w6', 'Wed_w4', 'Wed_w5', 'Thu_w3', 'Thu_w4'],
      orientationBusy: [],
      orientationMaxHours: null,
      wowMaxHours: null,
      orientationOT: 2,
      wowOT: 3,
      notes: '',
    },
    {
      id: 'm-yamen',
      name: 'Yamen',
      ausId: 'b00090006',
      wowBusy: ['Mon_w4', 'Mon_w5', 'Tue_w2', 'Tue_w4', 'Wed_w4', 'Wed_w5', 'Thu_w2', 'Thu_w4', 'Thu_w5', 'Thu_w6'],
      orientationBusy: [],
      orientationMaxHours: null,
      wowMaxHours: null,
      orientationOT: 0,
      wowOT: 1.5,
      notes: '',
    },
  ];

  const ws = createEmptyWorkspace();
  ws.members = members;
  ws.extraHelpers = [
    { id: 'ex-1', name: 'Tarteel', ausId: 'g00091001', hours: 16, ot: 0, notes: 'External helper' },
    { id: 'ex-2', name: 'Yaseen', ausId: 'g00091002', hours: 2.5, ot: 0, notes: 'External helper' },
  ];
  ws.orientationSchedule = autoFillOrientationWeek(members, 2);
  ws.wowSchedule = autoFillWowWeek(members, 2);
  return ws;
}
