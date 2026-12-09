export type DayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu';

export const DAYS: DayKey[] = ['Mon', 'Tue', 'Wed', 'Thu'];

export const DAY_LABELS: Record<DayKey, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
};

export interface TimeSlot {
  id: string;
  label: string;
  startMinutes: number; // minutes from midnight
  endMinutes: number;
  durationHours: number;
  shiftGroup?: string; // e.g. "Shift 1 (8:00 AM - 11:00 AM)" for Orientation Week
}

// Orientation Week: 1-hour slots from 8:00 AM to 5:00 PM
export const ORIENTATION_SLOTS: TimeSlot[] = [
  { id: 'o1', label: '8:00 AM – 9:00 AM', startMinutes: 480, endMinutes: 540, durationHours: 1, shiftGroup: 'Shift 1 (8:00 AM – 11:00 AM)' },
  { id: 'o2', label: '9:00 AM – 10:00 AM', startMinutes: 540, endMinutes: 600, durationHours: 1, shiftGroup: 'Shift 1 (8:00 AM – 11:00 AM)' },
  { id: 'o3', label: '10:00 AM – 11:00 AM', startMinutes: 600, endMinutes: 660, durationHours: 1, shiftGroup: 'Shift 1 (8:00 AM – 11:00 AM)' },
  { id: 'o4', label: '11:00 AM – 12:00 PM', startMinutes: 660, endMinutes: 720, durationHours: 1, shiftGroup: 'Shift 2 (11:00 AM – 2:00 PM)' },
  { id: 'o5', label: '12:00 PM – 1:00 PM', startMinutes: 720, endMinutes: 780, durationHours: 1, shiftGroup: 'Shift 2 (11:00 AM – 2:00 PM)' },
  { id: 'o6', label: '1:00 PM – 2:00 PM', startMinutes: 780, endMinutes: 840, durationHours: 1, shiftGroup: 'Shift 2 (11:00 AM – 2:00 PM)' },
  { id: 'o7', label: '2:00 PM – 3:00 PM', startMinutes: 840, endMinutes: 900, durationHours: 1, shiftGroup: 'Shift 3 (2:00 PM – 5:00 PM)' },
  { id: 'o8', label: '3:00 PM – 4:00 PM', startMinutes: 900, endMinutes: 960, durationHours: 1, shiftGroup: 'Shift 3 (2:00 PM – 5:00 PM)' },
  { id: 'o9', label: '4:00 PM – 5:00 PM', startMinutes: 960, endMinutes: 1020, durationHours: 1, shiftGroup: 'Shift 3 (2:00 PM – 5:00 PM)' },
];

// Week of Welcome: 1 hour 15 minute slots aligned to AUS class blocks
export const WOW_SLOTS: TimeSlot[] = [
  { id: 'w1', label: '8:00 AM – 9:15 AM', startMinutes: 480, endMinutes: 555, durationHours: 1.25 },
  { id: 'w2', label: '9:30 AM – 10:45 AM', startMinutes: 570, endMinutes: 645, durationHours: 1.25 },
  { id: 'w3', label: '11:00 AM – 12:15 PM', startMinutes: 660, endMinutes: 735, durationHours: 1.25 },
  { id: 'w4', label: '12:30 PM – 1:45 PM', startMinutes: 750, endMinutes: 825, durationHours: 1.25 },
  { id: 'w5', label: '2:00 PM – 3:15 PM', startMinutes: 840, endMinutes: 915, durationHours: 1.25 },
  { id: 'w6', label: '3:30 PM – 4:45 PM', startMinutes: 930, endMinutes: 1005, durationHours: 1.25 },
];

export type CellKey = `${DayKey}_${string}`; // e.g. "Mon_o1" or "Tue_w3"

export interface Member {
  id: string;
  name: string;
  ausId: string;
  /** Busy cells in Week of Welcome (university classes / labs / personal blocks) */
  wowBusy: CellKey[];
  /** Busy cells in Orientation Week (optional, e.g. training or personal unavailability) */
  orientationBusy: CellKey[];
  /** Optional max hours cap for Orientation Week (e.g. Marina = 3) */
  orientationMaxHours: number | null;
  /** Optional max hours cap for Week of Welcome */
  wowMaxHours: number | null;
  /** Manual overtime hours for Orientation Week */
  orientationOT: number;
  /** Manual overtime hours for Week of Welcome */
  wowOT: number;
  /** Free-text restriction notes (e.g. "Thu Aug 27: cannot stay till 5 PM") */
  notes: string;
}

export interface ExtraHelper {
  id: string;
  name: string;
  ausId: string;
  hours: number;
  ot: number;
  notes: string;
}

export interface WeekDates {
  Mon: string;
  Tue: string;
  Wed: string;
  Thu: string;
}

export interface ScheduleGrid {
  /** Maps CellKey ("Mon_o1") -> array of Member IDs */
  [cellKey: string]: string[];
}

export interface WorkspaceState {
  version: number;
  semesterLabel: string;
  orientationDates: WeekDates;
  wowDates: WeekDates;
  minPerShift: number;
  members: Member[];
  extraHelpers: ExtraHelper[];
  orientationSchedule: ScheduleGrid;
  wowSchedule: ScheduleGrid;
  updatedAt: string;
}
