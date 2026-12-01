export type LabSubBatch = "G1" | "G2";

export type TimetableSlot = {
  id: string;
  day: 1 | 2 | 3 | 4 | 5; // 1 = Monday .. 5 = Friday
  dayName: "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday";
  start: string; // HH:MM in 24h IST
  end: string;   // HH:MM in 24h IST
  slotLetter: string;
  courseCode: string;
  courseTitle: string;
  room: string;
  type: "Theory" | "Lab";
  faculty: string;
  subBatch?: LabSubBatch; // undefined = full Section G
};

export const TIMETABLE_META = {
  campus: "Amrita School of Artificial Intelligence, Bengaluru",
  semester: "First Year 2026–27 (Odd Semester)",
  section: "Section G · AI & DS",
  homeRoom: "D205",
  advisors: "Dr. Saurabh Sharma, Mr. Niranjan",
  effectiveFrom: "27-07-2026",
};

export const SECTION_G_SLOTS: TimetableSlot[] = [
  // MONDAY
  {
    id: "mon-lab-g1",
    day: 1,
    dayName: "Monday",
    start: "08:10",
    end: "10:25",
    slotLetter: "D LAB",
    courseCode: "23AID102",
    courseTitle: "Elements of Computing 1 Lab",
    room: "C405",
    type: "Lab",
    faculty: "Ms. Arya R · Dr. Ritesh Raj, Mr. Shivshankar",
    subBatch: "G1",
  },
  {
    id: "mon-lab-g2",
    day: 1,
    dayName: "Monday",
    start: "08:10",
    end: "10:25",
    slotLetter: "I LAB",
    courseCode: "23ENG101",
    courseTitle: "Technical Communication Lab",
    room: "Language Lab",
    type: "Lab",
    faculty: "Dr. Revathy Hemachandran",
    subBatch: "G2",
  },
  {
    id: "mon-4",
    day: 1,
    dayName: "Monday",
    start: "11:00",
    end: "11:50",
    slotLetter: "B",
    courseCode: "23PHY104",
    courseTitle: "Computational Mechanics 1",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Vineet Nair",
  },
  {
    id: "mon-5",
    day: 1,
    dayName: "Monday",
    start: "11:50",
    end: "12:40",
    slotLetter: "F",
    courseCode: "23BIO112",
    courseTitle: "Introduction to Biological Data",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Vasavi C S",
  },
  {
    id: "mon-pm-lab",
    day: 1,
    dayName: "Monday",
    start: "13:25",
    end: "15:40",
    slotLetter: "C LAB",
    courseCode: "23AID101",
    courseTitle: "Computational Thinking Lab",
    room: "CP LAB 4",
    type: "Lab",
    faculty: "Dr. Sreevidya B · Ms. Shalini Tiwari, Ms. Divya",
  },

  // TUESDAY
  {
    id: "tue-1",
    day: 2,
    dayName: "Tuesday",
    start: "08:10",
    end: "09:00",
    slotLetter: "D",
    courseCode: "23AID102",
    courseTitle: "Elements of Computing 1",
    room: "D205",
    type: "Theory",
    faculty: "Ms. Arya R",
  },
  {
    id: "tue-2",
    day: 2,
    dayName: "Tuesday",
    start: "09:00",
    end: "09:50",
    slotLetter: "A",
    courseCode: "23MAT106",
    courseTitle: "Mathematics for Intelligent Systems 1",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Kesavulu Naidu V",
  },
  {
    id: "tue-3",
    day: 2,
    dayName: "Tuesday",
    start: "09:50",
    end: "10:40",
    slotLetter: "B",
    courseCode: "23PHY104",
    courseTitle: "Computational Mechanics 1",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Vineet Nair",
  },
  {
    id: "tue-mid-lab",
    day: 2,
    dayName: "Tuesday",
    start: "10:50",
    end: "13:05",
    slotLetter: "F LAB",
    courseCode: "23BIO112",
    courseTitle: "Introduction to Biological Data Lab",
    room: "CP LAB 4",
    type: "Lab",
    faculty: "Dr. Vasavi C S",
  },
  {
    id: "tue-6",
    day: 2,
    dayName: "Tuesday",
    start: "14:00",
    end: "14:50",
    slotLetter: "I",
    courseCode: "23ENG101",
    courseTitle: "Technical Communication",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Revathy Hemachandran",
  },
  {
    id: "tue-7",
    day: 2,
    dayName: "Tuesday",
    start: "14:50",
    end: "15:40",
    slotLetter: "G",
    courseCode: "22ADM101",
    courseTitle: "Foundations of Indian Heritage",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Saurabh Sharma",
  },

  // WEDNESDAY
  {
    id: "wed-1",
    day: 3,
    dayName: "Wednesday",
    start: "08:10",
    end: "09:00",
    slotLetter: "A",
    courseCode: "23MAT106",
    courseTitle: "Mathematics for Intelligent Systems 1",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Kesavulu Naidu V",
  },
  {
    id: "wed-2",
    day: 3,
    dayName: "Wednesday",
    start: "09:00",
    end: "09:50",
    slotLetter: "G",
    courseCode: "22ADM101",
    courseTitle: "Foundations of Indian Heritage",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Saurabh Sharma",
  },
  {
    id: "wed-3",
    day: 3,
    dayName: "Wednesday",
    start: "09:50",
    end: "10:40",
    slotLetter: "H",
    courseCode: "22AVP103",
    courseTitle: "Mastery Over Mind",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Manju Khanna",
  },
  {
    id: "wed-4",
    day: 3,
    dayName: "Wednesday",
    start: "11:00",
    end: "11:50",
    slotLetter: "I",
    courseCode: "23ENG101",
    courseTitle: "Technical Communication",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Revathy Hemachandran",
  },
  {
    id: "wed-5",
    day: 3,
    dayName: "Wednesday",
    start: "11:50",
    end: "12:40",
    slotLetter: "E",
    courseCode: "23EEE103",
    courseTitle: "Introduction to Electrical Engineering",
    room: "D205",
    type: "Theory",
    faculty: "Ms. Lekshmi S",
  },
  {
    id: "wed-pm-lab",
    day: 3,
    dayName: "Wednesday",
    start: "13:25",
    end: "15:40",
    slotLetter: "B LAB",
    courseCode: "23PHY104",
    courseTitle: "Computational Mechanics 1 Lab",
    room: "CP LAB 4",
    type: "Lab",
    faculty: "Dr. Vineet Nair · Dr. Nagesh Subanna",
  },

  // THURSDAY
  {
    id: "thu-1",
    day: 4,
    dayName: "Thursday",
    start: "08:10",
    end: "09:00",
    slotLetter: "F",
    courseCode: "23BIO112",
    courseTitle: "Introduction to Biological Data",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Vasavi C S",
  },
  {
    id: "thu-2",
    day: 4,
    dayName: "Thursday",
    start: "09:00",
    end: "09:50",
    slotLetter: "C",
    courseCode: "23AID101",
    courseTitle: "Computational Thinking",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Sreevidya B",
  },
  {
    id: "thu-3",
    day: 4,
    dayName: "Thursday",
    start: "09:50",
    end: "10:40",
    slotLetter: "E",
    courseCode: "23EEE103",
    courseTitle: "Introduction to Electrical Engineering",
    room: "D205",
    type: "Theory",
    faculty: "Ms. Lekshmi S",
  },
  {
    id: "thu-mid-lab",
    day: 4,
    dayName: "Thursday",
    start: "10:50",
    end: "13:05",
    slotLetter: "A LAB",
    courseCode: "23MAT106",
    courseTitle: "Mathematics for Intelligent Systems 1 Lab",
    room: "CAE LAB",
    type: "Lab",
    faculty: "Dr. Kesavulu Naidu V",
  },
  {
    id: "thu-6",
    day: 4,
    dayName: "Thursday",
    start: "14:00",
    end: "14:50",
    slotLetter: "D",
    courseCode: "23AID102",
    courseTitle: "Elements of Computing 1",
    room: "D205",
    type: "Theory",
    faculty: "Ms. Arya R",
  },
  {
    id: "thu-7",
    day: 4,
    dayName: "Thursday",
    start: "14:50",
    end: "15:40",
    slotLetter: "H",
    courseCode: "22AVP103",
    courseTitle: "Mastery Over Mind",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Manju Khanna",
  },

  // FRIDAY
  {
    id: "fri-lab-g1",
    day: 5,
    dayName: "Friday",
    start: "08:10",
    end: "10:25",
    slotLetter: "I LAB",
    courseCode: "23ENG101",
    courseTitle: "Technical Communication Lab",
    room: "Language Lab",
    type: "Lab",
    faculty: "Dr. Revathy Hemachandran",
    subBatch: "G1",
  },
  {
    id: "fri-lab-g2",
    day: 5,
    dayName: "Friday",
    start: "08:10",
    end: "10:25",
    slotLetter: "D LAB",
    courseCode: "23AID102",
    courseTitle: "Elements of Computing 1 Lab",
    room: "CP LAB 4",
    type: "Lab",
    faculty: "Ms. Arya R · Dr. Ritesh Raj, Mr. Shivshankar",
    subBatch: "G2",
  },
  {
    id: "fri-mid-lab",
    day: 5,
    dayName: "Friday",
    start: "10:50",
    end: "13:05",
    slotLetter: "E LAB",
    courseCode: "23EEE103",
    courseTitle: "Introduction to Electrical Engineering Lab",
    room: "CAE LAB",
    type: "Lab",
    faculty: "Ms. Lekshmi S",
  },
  {
    id: "fri-6",
    day: 5,
    dayName: "Friday",
    start: "14:00",
    end: "14:50",
    slotLetter: "C",
    courseCode: "23AID101",
    courseTitle: "Computational Thinking",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Sreevidya B",
  },
  {
    id: "fri-7",
    day: 5,
    dayName: "Friday",
    start: "14:50",
    end: "15:40",
    slotLetter: "A",
    courseCode: "23MAT106",
    courseTitle: "Mathematics for Intelligent Systems 1",
    room: "D205",
    type: "Theory",
    faculty: "Dr. Kesavulu Naidu V",
  },
];

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function getIstClock(now = new Date()): {
  dayOfWeek: number; // 0=Sun .. 6=Sat
  minutes: number;
  timeLabel: string;
  dayLabel: string;
} {
  // Convert UTC timestamp to IST (UTC + 5h30m)
  const istMs = now.getTime() + (5 * 60 + 30) * 60 * 1000;
  const ist = new Date(istMs);
  const dayOfWeek = ist.getUTCDay();
  const h = ist.getUTCHours();
  const m = ist.getUTCMinutes();
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const hh = String(h).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  return {
    dayOfWeek,
    minutes: h * 60 + m,
    timeLabel: `${hh}:${mm} IST`,
    dayLabel: days[dayOfWeek],
  };
}

export function getSlotsForSubBatch(batch: LabSubBatch): TimetableSlot[] {
  return SECTION_G_SLOTS.filter((s) => !s.subBatch || s.subBatch === batch);
}

export type LiveScheduleStatus = {
  istTimeLabel: string;
  istDayLabel: string;
  currentSlot: TimetableSlot | null;
  minutesRemainingInCurrent: number | null;
  progressPct: number | null;
  nextSlot: TimetableSlot;
  minutesUntilNext: number | null; // only when same-day upcoming
  nextIsToday: boolean;
};

export function getLiveScheduleStatus(batch: LabSubBatch = "G1", now = new Date()): LiveScheduleStatus {
  const { dayOfWeek, minutes, timeLabel, dayLabel } = getIstClock(now);
  const slots = getSlotsForSubBatch(batch);

  let currentSlot: TimetableSlot | null = null;
  let minutesRemainingInCurrent: number | null = null;
  let progressPct: number | null = null;

  if (dayOfWeek >= 1 && dayOfWeek <= 5) {
    const todaySlots = slots.filter((s) => s.day === dayOfWeek);
    for (const s of todaySlots) {
      const st = toMinutes(s.start);
      const en = toMinutes(s.end);
      if (minutes >= st && minutes < en) {
        currentSlot = s;
        minutesRemainingInCurrent = en - minutes;
        progressPct = Math.round(((minutes - st) / (en - st)) * 100);
        break;
      }
    }

    const upcomingToday = todaySlots.find((s) => toMinutes(s.start) > minutes);
    if (upcomingToday) {
      return {
        istTimeLabel: timeLabel,
        istDayLabel: dayLabel,
        currentSlot,
        minutesRemainingInCurrent,
        progressPct,
        nextSlot: upcomingToday,
        minutesUntilNext: toMinutes(upcomingToday.start) - minutes,
        nextIsToday: true,
      };
    }
  }

  // Otherwise find first slot on next weekday
  const nextWeekday = dayOfWeek >= 5 || dayOfWeek === 0 ? 1 : ((dayOfWeek + 1) as 1 | 2 | 3 | 4 | 5);
  const nextDaySlots = slots.filter((s) => s.day === nextWeekday);

  return {
    istTimeLabel: timeLabel,
    istDayLabel: dayLabel,
    currentSlot,
    minutesRemainingInCurrent,
    progressPct,
    nextSlot: nextDaySlots[0] || slots[0],
    minutesUntilNext: null,
    nextIsToday: false,
  };
}
