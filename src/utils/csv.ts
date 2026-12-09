import { CellKey, DayKey, Member, WOW_SLOTS } from '../types';
import { makeCellKey } from './scheduler';

export const SAMPLE_CSV_TEMPLATE = `Name,AUS_ID,Day,Start,End,Notes
Marina,b00090004,Mon,09:30,10:45,Class Piano I
Marina,b00090004,Mon,11:00,12:15,Electric Machines
Marina,b00090004,Mon,14:00,16:50,Analog Electronics Lab
Marina,b00090004,Thu,15:30,16:45,Cannot stay till 5 PM
Suhaib,b00090002,Mon,08:00,09:15,Theatre Appreciation
Suhaib,b00090002,Mon,09:30,10:45,Computer Security
Suhaib,b00090002,Tue,09:30,10:45,Programming Languages
Fedaa,b00090001,Mon,08:00,09:15,CMP 450
Fedaa,b00090001,Wed,12:30,13:45,CMP 340`;

function parseDay(raw: string): DayKey | null {
  const s = raw.trim().toLowerCase();
  if (s.startsWith('mon')) return 'Mon';
  if (s.startsWith('tue')) return 'Tue';
  if (s.startsWith('wed')) return 'Wed';
  if (s.startsWith('thu')) return 'Thu';
  return null;
}

/** Parses "09:30", "9:30 AM", "14:00", "2:00 PM" -> minutes from midnight */
function parseTimeToMinutes(raw: string): number | null {
  const s = raw.trim().toUpperCase();
  const match = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  const ampm = match[3];
  if (ampm === 'PM' && hours < 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null;
  return hours * 60 + mins;
}

export interface CsvImportResult {
  members: Member[];
  warnings: string[];
  rowsParsed: number;
}

/**
 * Parses structured CSV with columns: Name, AUS_ID, Day, Start, End, Notes (optional).
 * Rejects unformatted text dumps cleanly with actionable error messages.
 */
export function parseMembersCsv(
  csvText: string,
  existingMembers: Member[]
): CsvImportResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    throw new Error(
      'CSV must contain a header row (Name,AUS_ID,Day,Start,End,Notes) and at least one data row.'
    );
  }

  const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const nameIdx = header.findIndex((h) => h === 'name' || h === 'member');
  const idIdx = header.findIndex((h) => h === 'aus_id' || h === 'aus id' || h === 'id');
  const dayIdx = header.findIndex((h) => h === 'day');
  const startIdx = header.findIndex((h) => h === 'start' || h === 'start_time');
  const endIdx = header.findIndex((h) => h === 'end' || h === 'end_time');
  const notesIdx = header.findIndex((h) => h === 'notes' || h === 'note' || h === 'course');

  if (nameIdx === -1 || dayIdx === -1 || startIdx === -1 || endIdx === -1) {
    throw new Error(
      'Invalid CSV header. Required columns: Name, AUS_ID, Day, Start, End (optional: Notes). Raw unformatted schedules are not accepted.'
    );
  }

  const byKey = new Map<string, Member>();
  for (const m of existingMembers) {
    byKey.set(m.name.toLowerCase(), { ...m, wowBusy: [...m.wowBusy] });
  }

  const warnings: string[] = [];
  let rowsParsed = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const name = cols[nameIdx] ?? '';
    const ausId = idIdx !== -1 ? cols[idIdx] ?? '' : '';
    const dayRaw = cols[dayIdx] ?? '';
    const startRaw = cols[startIdx] ?? '';
    const endRaw = cols[endIdx] ?? '';
    const note = notesIdx !== -1 ? cols[notesIdx] ?? '' : '';

    if (!name) {
      warnings.push(`Row ${i + 1}: Missing member name, skipped.`);
      continue;
    }

    const key = name.toLowerCase();
    let member = byKey.get(key);
    if (!member) {
      member = {
        id: `m-${Date.now()}-${i}`,
        name,
        ausId: ausId || 'TBD',
        wowBusy: [],
        orientationBusy: [],
        orientationMaxHours: null,
        wowMaxHours: null,
        orientationOT: 0,
        wowOT: 0,
        notes: '',
      };
      byKey.set(key, member);
    } else if (ausId && (!member.ausId || member.ausId === 'TBD')) {
      member.ausId = ausId;
    }

    if (!dayRaw && !startRaw && !endRaw) {
      // Member with no classes listed
      rowsParsed++;
      continue;
    }

    const day = parseDay(dayRaw);
    const startMin = parseTimeToMinutes(startRaw);
    const endMin = parseTimeToMinutes(endRaw);

    if (!day || startMin === null || endMin === null || endMin <= startMin) {
      warnings.push(
        `Row ${i + 1} (${name}): Could not parse day/time "${dayRaw} ${startRaw}-${endRaw}". Use Mon/Tue/Wed/Thu and HH:MM (e.g. 09:30 or 2:00 PM).`
      );
      continue;
    }

    // Mark all overlapping Week of Welcome slots as busy
    for (const slot of WOW_SLOTS) {
      const overlaps = startMin < slot.endMinutes && endMin > slot.startMinutes;
      if (overlaps) {
        const cellKey: CellKey = makeCellKey(day, slot.id);
        if (!member.wowBusy.includes(cellKey)) {
          member.wowBusy.push(cellKey);
        }
      }
    }

    if (note && note.toLowerCase().includes('cannot') && !member.notes.includes(note)) {
      member.notes = member.notes ? `${member.notes}; ${note}` : note;
    }

    rowsParsed++;
  }

  return {
    members: Array.from(byKey.values()),
    warnings,
    rowsParsed,
  };
}
