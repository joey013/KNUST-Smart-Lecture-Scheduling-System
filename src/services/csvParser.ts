/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNUST Smart Class Scheduling System - CSV Timetable Parser & Validation Engine
 * Flexible column mapper, error detector, duplicate detector, and merged-group tagger.
 */

import {
  Classroom,
  Course,
  CsvColumnMapping,
  CsvValidationItem,
  DayOfWeek,
  Department,
  LectureSession,
  Lecturer,
  StudentGroup
} from '../types';
import { CAMPUS_DAYS, SchedulingContext, timeToMinutes } from './schedulingEngine';

export const DEFAULT_CSV_SAMPLE = `Course Code,Course Title,Department,Lecturer,Student Group,Class Size,Day,Start Time,End Time,Classroom,Room Capacity,Merged With
MATH 151,Applied Mathematics I,Computer Engineering,Prof. Kwame Boateng,CE-Y1,120,Monday,08:00,10:00,CoE Great Hall,500,JOINT_MATH_Y1
EE 151,Applied Electricity,Electrical Engineering,Prof. Kwame Boateng,EE-Y1,125,Monday,08:00,10:00,CoE Great Hall,500,JOINT_MATH_Y1
COE 251,Data Structures & Algorithms,Computer Engineering,Dr. Abena Mensah,CE-Y2,110,Wednesday,10:00,12:00,PB 001,300,JOINT_SIGNALS_Y2
EE 251,Signals & Systems,Electrical Engineering,Dr. Abena Mensah,EE-Y2,105,Wednesday,10:00,12:00,PB 001,300,JOINT_SIGNALS_Y2
COE 253,Digital Systems Design,Computer Engineering,Dr. Joyce Agyeiwaa,CE-Y2,110,Tuesday,08:00,10:00,ELT 1,220,
ME 251,Applied Thermodynamics,Mechanical Engineering,Ing. Nana Yaw Asabere,ME-Y2,140,Monday,10:00,12:00,CLT 1,250,
CEV 251,Fluid Mechanics,Civil Engineering,Dr. Kofi Osei-Tutu,CEV-Y2,130,Thursday,12:00,14:00,CLT 1,250,
COE 351,Computer Architecture,Computer Engineering,Prof. Kwame Boateng,CE-Y3,95,Thursday,08:00,10:00,CANB 201,180,`;

export function parseCsvText(csvText: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = csvText
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.length > 0);

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  // Helper to split CSV row taking quotes into account
  const splitCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += char;
      }
    }
    result.push(cur.trim());
    return result;
  };

  const headers = splitCsvLine(lines[0]);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = splitCsvLine(lines[i]);
    const rowObj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rowObj[h] = values[idx] || '';
    });
    rows.push(rowObj);
  }

  return { headers, rows };
}

/**
 * Intelligent auto-mapping heuristics for KNUST timetable column headers
 */
export function autoDetectColumnMapping(headers: string[]): CsvColumnMapping {
  const findMatch = (candidates: string[]): string => {
    const match = headers.find(h => {
      const lower = h.toLowerCase().replace(/[^a-z0-9]/g, '');
      return candidates.some(c => lower.includes(c));
    });
    return match || '';
  };

  return {
    courseCode: findMatch(['coursecode', 'code', 'course_code', 'course']),
    courseTitle: findMatch(['title', 'coursetitle', 'coursename', 'name', 'subject']),
    departmentCode: findMatch(['dept', 'department', 'programme', 'program']),
    lecturerName: findMatch(['lecturer', 'instructor', 'teacher', 'prof', 'staff']),
    studentGroupCode: findMatch(['group', 'studentgroup', 'class', 'batch', 'year', 'level']),
    groupPopulation: findMatch(['size', 'population', 'students', 'count']),
    day: findMatch(['day', 'weekday']),
    startTime: findMatch(['start', 'starttime', 'from']),
    endTime: findMatch(['end', 'endtime', 'to']),
    classroomName: findMatch(['room', 'classroom', 'hall', 'venue', 'location', 'theatre']),
    roomCapacity: findMatch(['roomcapacity', 'hallcapacity', 'venuecapacity', 'capacity']),
    mergedTag: findMatch(['merged', 'mergedwith', 'joint', 'combined', 'grouptag', 'mergeid'])
  };
}

/**
 * Validates parsed CSV rows against internal rules and context
 */
export function validateCsvRows(
  rows: Record<string, string>[],
  mapping: CsvColumnMapping,
  context: SchedulingContext
): CsvValidationItem[] {
  const validatedItems: CsvValidationItem[] = [];
  const seenSignatures = new Set<string>();

  rows.forEach((row, index) => {
    const messages: string[] = [];
    let status: 'VALID' | 'WARNING' | 'ERROR' = 'VALID';

    const courseCode = (mapping.courseCode ? row[mapping.courseCode] : '')?.trim() || '';
    const courseTitle = (mapping.courseTitle ? row[mapping.courseTitle] : '')?.trim() || '';
    const dept = (mapping.departmentCode ? row[mapping.departmentCode] : '')?.trim() || '';
    const lecturer = (mapping.lecturerName ? row[mapping.lecturerName] : '')?.trim() || '';
    const group = (mapping.studentGroupCode ? row[mapping.studentGroupCode] : '')?.trim() || '';
    const groupPop = (mapping.groupPopulation ? row[mapping.groupPopulation] : '')?.trim() || '';
    const day = (mapping.day ? row[mapping.day] : '')?.trim() || '';
    const startTime = (mapping.startTime ? row[mapping.startTime] : '')?.trim() || '';
    const endTime = (mapping.endTime ? row[mapping.endTime] : '')?.trim() || '';
    const room = (mapping.classroomName ? row[mapping.classroomName] : '')?.trim() || '';
    const roomCap = (mapping.roomCapacity ? row[mapping.roomCapacity] : '')?.trim() || '';
    const mergedTag = (mapping.mergedTag ? row[mapping.mergedTag] : '')?.trim() || '';

    // 1. Missing required fields check
    if (!courseCode) {
      messages.push('Missing required Course Code.');
      status = 'ERROR';
    }
    if (!day) {
      messages.push('Missing required Day.');
      status = 'ERROR';
    }
    if (!startTime || !endTime) {
      messages.push('Missing Start Time or End Time.');
      status = 'ERROR';
    }
    if (!room) {
      messages.push('Missing Classroom/Hall venue.');
      status = 'ERROR';
    }

    // 2. Day format check
    const normalizedDay = CAMPUS_DAYS.find(
      d => d.toLowerCase() === day.toLowerCase()
    );
    if (day && !normalizedDay) {
      messages.push(`Invalid day "${day}". Must be Monday through Saturday.`);
      status = 'ERROR';
    }

    // 3. Time format & range checks
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (startTime && !timeRegex.test(startTime)) {
      messages.push(`Invalid start time "${startTime}". Use HH:MM 24-hr format (e.g. 08:00).`);
      status = 'ERROR';
    }
    if (endTime && !timeRegex.test(endTime)) {
      messages.push(`Invalid end time "${endTime}". Use HH:MM 24-hr format (e.g. 10:00).`);
      status = 'ERROR';
    }
    if (timeRegex.test(startTime) && timeRegex.test(endTime)) {
      const sMin = timeToMinutes(startTime);
      const eMin = timeToMinutes(endTime);
      if (sMin >= eMin) {
        messages.push(`Start time (${startTime}) cannot be after or equal to end time (${endTime}).`);
        status = 'ERROR';
      }
    }

    // 4. Duplicate Record Detection
    const recordSignature = `${courseCode}_${group}_${day}_${startTime}_${endTime}_${room}`.toUpperCase();
    if (seenSignatures.has(recordSignature)) {
      messages.push(`Duplicate lecture record found in CSV file.`);
      status = 'ERROR';
    } else {
      seenSignatures.add(recordSignature);
    }

    // 5. Inconsistent Course/Dept matching warnings
    if (courseCode) {
      const courseMatch = context.courses.find(
        c => c.code.toLowerCase() === courseCode.toLowerCase()
      );
      if (!courseMatch) {
        messages.push(`Course "${courseCode}" does not match registered catalog; will be auto-registered.`);
        if (status !== 'ERROR') status = 'WARNING';
      }
    }

    if (dept && context.departments) {
      const deptMatch = context.departments.find(
        (d: Department) =>
          d.code.toLowerCase() === dept.toLowerCase() ||
          d.name.toLowerCase() === dept.toLowerCase() ||
          d.name.toLowerCase().includes(dept.toLowerCase()) ||
          dept.toLowerCase().includes(d.name.toLowerCase())
      );
      if (!deptMatch) {
        messages.push(`Department "${dept}" not directly matched; will be auto-registered.`);
        if (status !== 'ERROR') status = 'WARNING';
      }
    }

    if (room) {
      const roomMatch = context.classrooms.find(
        r => r.name.toLowerCase() === room.toLowerCase()
      );
      if (!roomMatch) {
        messages.push(`Classroom "${room}" not currently in database; will be auto-created.`);
        if (status !== 'ERROR') status = 'WARNING';
      }
    }

    if (mergedTag) {
      messages.push(`Flagged as Merged Lecture (Tag: ${mergedTag}).`);
    }

    validatedItems.push({
      rowIndex: index + 1,
      data: {
        courseCode,
        courseTitle,
        departmentCode: dept,
        lecturerName: lecturer,
        studentGroupCode: group,
        groupPopulation: groupPop,
        day: normalizedDay || day,
        startTime,
        endTime,
        classroomName: room,
        roomCapacity: roomCap,
        mergedTag
      },
      status,
      messages
    });
  });

  return validatedItems;
}

function inferKnustFaculty(deptNameOrCode: string): string {
  const lower = deptNameOrCode.toLowerCase();
  if (
    lower.includes('computer') ||
    lower.includes('electrical') ||
    lower.includes('telecom') ||
    lower.includes('biomedical')
  ) {
    return 'Faculty of Electrical and Computer Engineering';
  }
  if (
    lower.includes('civil') ||
    lower.includes('geomatic') ||
    lower.includes('geological') ||
    lower.includes('agric')
  ) {
    return 'Faculty of Civil and Geo Engineering';
  }
  return 'Faculty of Mechanical and Chemical Engineering';
}

function inferBuildingName(roomName: string): string {
  const upper = roomName.toUpperCase();
  if (upper.startsWith('PB')) return 'Petroleum Building (PB)';
  if (upper.startsWith('NEB')) return 'New Engineering Block (NEB)';
  if (upper.startsWith('FOSS')) return 'FOSS Lecture Complex';
  if (upper === 'ENG AUDIT') return 'College of Engineering Auditorium';
  if (upper === 'VSLA' || upper === 'VCR') return 'Central Engineering Lecture Complex';
  if (upper === 'LT' || upper === 'ECR' || upper === 'D/E') return 'Engineering Drawing & Lecture Wing';
  if (upper.includes('LAB') || upper.includes('PRACTICAL')) return 'College of Engineering Laboratories';
  if (upper === 'PROJECT') return 'Departmental Project Studios';
  return 'College of Engineering';
}

function splitLecturerTitle(rawName: string): { title: string; fullName: string } {
  const trimmed = rawName.trim();
  const titleMatch = trimmed.match(/^(Prof\.|Dr\.|Ing\.|Mr\.|Mrs\.|Ms\.)\s+(.+)$/i);
  if (titleMatch) {
    return { title: titleMatch[1], fullName: titleMatch[2].trim() };
  }
  return { title: 'Lecturer', fullName: trimmed };
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
}

export interface CsvConversionResult {
  sessions: LectureSession[];
  newCourses: Array<{ code: string; title: string; deptId: string }>;
  newClassrooms: Array<{ name: string; capacity: number }>;
  createdDepartments: Department[];
  createdStudentGroups: StudentGroup[];
  createdLecturers: Lecturer[];
  createdCourses: Course[];
  createdClassrooms: Classroom[];
}

/**
 * Transforms validated CSV records into LectureSession instances
 * Automatically resolves/creates departments, groups, courses, lecturers, and rooms,
 * and aggregates rows sharing identical merged tags!
 */
export function convertCsvToSessions(
  validatedItems: CsvValidationItem[],
  context: SchedulingContext,
  options?: { freshCatalog?: boolean }
): CsvConversionResult {
  const sessions: LectureSession[] = [];
  const validRows = validatedItems.filter(v => v.status !== 'ERROR');
  const freshCatalog = Boolean(options?.freshCatalog);

  const newCourses: Array<{ code: string; title: string; deptId: string }> = [];
  const newClassrooms: Array<{ name: string; capacity: number }> = [];

  const createdDepartments: Department[] = [];
  const createdStudentGroups: StudentGroup[] = [];
  const createdLecturers: Lecturer[] = [];
  const createdCourses: Course[] = [];
  const createdClassrooms: Classroom[] = [];

  const baseDepts = freshCatalog ? [] : context.departments;
  const baseGroups = freshCatalog ? [] : context.studentGroups;
  const baseLecturers = freshCatalog ? [] : context.lecturers;
  const baseCourses = freshCatalog ? [] : context.courses;
  const baseRooms = freshCatalog ? [] : context.classrooms;

  const deptMap = new Map<string, Department>();
  baseDepts.forEach(d => {
    deptMap.set(d.id, d);
    deptMap.set(d.code.toLowerCase(), d);
    deptMap.set(d.name.toLowerCase(), d);
  });

  const groupMap = new Map<string, StudentGroup>();
  baseGroups.forEach(g => {
    groupMap.set(g.id, g);
    groupMap.set(g.code.toLowerCase(), g);
    groupMap.set(`group-${slugify(g.code)}`, g);
  });

  const lecturerMap = new Map<string, Lecturer>();
  baseLecturers.forEach(l => {
    lecturerMap.set(l.id, l);
    lecturerMap.set(l.fullName.toLowerCase(), l);
    lecturerMap.set(`${l.title} ${l.fullName}`.toLowerCase(), l);
    lecturerMap.set(`lec-${slugify(l.fullName)}`, l);
    lecturerMap.set(`lec-${slugify(`${l.title} ${l.fullName}`)}`, l);
  });

  const courseMap = new Map<string, Course>();
  baseCourses.forEach(c => {
    courseMap.set(c.id, c);
    courseMap.set(c.code.toLowerCase(), c);
    courseMap.set(`course-${slugify(c.code)}`, c);
  });

  const roomMap = new Map<string, Classroom>();
  baseRooms.forEach(r => {
    roomMap.set(r.id, r);
    roomMap.set(r.name.toLowerCase(), r);
    roomMap.set(`room-${slugify(r.name)}`, r);
  });

  let seq = 0;

  const resolveDepartment = (rawDept: string, rawGroupCode: string): Department => {
    const deptStr = rawDept.trim();
    const groupPrefix = rawGroupCode.includes('-') ? rawGroupCode.split('-')[0].trim() : '';

    // 1. Exact code match from group prefix first (e.g. PCE-Y1 -> PCE, CE-Y1 -> CE)
    if (groupPrefix && deptMap.has(groupPrefix.toLowerCase())) {
      return deptMap.get(groupPrefix.toLowerCase())!;
    }
    // 2. Exact department name or code match
    if (deptStr && deptMap.has(deptStr.toLowerCase())) {
      return deptMap.get(deptStr.toLowerCase())!;
    }
    // 3. Only try word-boundary fuzzy match when no group prefix distinguishes departments
    if (deptStr && !groupPrefix) {
      const lower = deptStr.toLowerCase();
      const fuzzy = [...deptMap.values()].find(
        d => d.name.toLowerCase() === lower || (lower.length >= 6 && d.name.toLowerCase().startsWith(lower))
      );
      if (fuzzy) return fuzzy;
    }

    const code = (groupPrefix || deptStr.slice(0, 4) || 'GEN').toUpperCase();
    const name = deptStr || `${code} Engineering`;
    const id = `dept-${slugify(code)}`;
    if (deptMap.has(id)) return deptMap.get(id)!;

    const created: Department = {
      id,
      code,
      name,
      faculty: inferKnustFaculty(`${name} ${code}`)
    };
    createdDepartments.push(created);
    deptMap.set(id, created);
    deptMap.set(code.toLowerCase(), created);
    deptMap.set(name.toLowerCase(), created);
    return created;
  };

  const resolveStudentGroup = (
    rawGroupCode: string,
    rawDept: string,
    rawPop: unknown,
    fallbackId: string
  ): StudentGroup | string => {
    const gCode = rawGroupCode.trim();
    if (!gCode) {
      return fallbackId;
    }
    const canonicalId = `group-${slugify(gCode)}`;
    const existing = groupMap.get(gCode.toLowerCase()) || groupMap.get(canonicalId);
    if (existing) return existing;

    const dept = resolveDepartment(rawDept, gCode);
    const yearMatch = gCode.match(/Y(\d+)/i);
    const yearLevel = yearMatch ? Number(yearMatch[1]) : 1;
    const parsedPop = Number(rawPop);
    const population = Number.isFinite(parsedPop) && parsedPop > 0 ? parsedPop : 80;

    const created: StudentGroup = {
      id: canonicalId,
      name: `${dept.name} Year ${yearLevel}`,
      code: gCode,
      departmentId: dept.id,
      yearLevel,
      population
    };
    createdStudentGroups.push(created);
    groupMap.set(canonicalId, created);
    groupMap.set(gCode.toLowerCase(), created);
    return created;
  };

  const resolveClassroom = (rawRoomName: string, rawCap: unknown, defaultCap: number): Classroom => {
    const rName = rawRoomName.trim();
    const canonicalId = `room-${slugify(rName)}`;
    const existing = roomMap.get(rName.toLowerCase()) || roomMap.get(canonicalId);
    if (existing) return existing;

    const parsedCap = Number(rawCap);
    const capacity = Number.isFinite(parsedCap) && parsedCap > 0 ? parsedCap : defaultCap;
    const created: Classroom = {
      id: canonicalId,
      name: rName,
      building: inferBuildingName(rName),
      capacity,
      hasAirConditioning: capacity >= 200 || rName.toUpperCase().startsWith('NEB') || rName.toUpperCase().startsWith('PB'),
      hasProjector: rName.toUpperCase() !== 'PROJECT' && rName.toUpperCase() !== 'TBA',
      hasAudioSystem: capacity >= 200
    };
    createdClassrooms.push(created);
    newClassrooms.push({ name: rName, capacity });
    roomMap.set(canonicalId, created);
    roomMap.set(rName.toLowerCase(), created);
    return created;
  };

  const resolveCourse = (rawCode: string, rawTitle: string, deptId: string): Course => {
    const cCode = rawCode.trim();
    const canonicalId = `course-${slugify(cCode)}`;
    const existing = courseMap.get(cCode.toLowerCase()) || courseMap.get(canonicalId);
    if (existing) return existing;

    const title = rawTitle.trim() || cCode;
    const created: Course = {
      id: canonicalId,
      code: cCode,
      title,
      creditHours: 3,
      departmentId: deptId
    };
    createdCourses.push(created);
    newCourses.push({ code: cCode, title, deptId });
    courseMap.set(canonicalId, created);
    courseMap.set(cCode.toLowerCase(), created);
    return created;
  };

  const resolveLecturer = (rawLecturerName: string, deptId: string): string => {
    const lecName = rawLecturerName.trim();
    if (!lecName) {
      return baseLecturers[0]?.id || 'lec-boateng';
    }
    const lower = lecName.toLowerCase();
    const slug = slugify(lecName);
    const canonicalId = `lec-${slug}`;

    if (lecturerMap.has(canonicalId)) return lecturerMap.get(canonicalId)!.id;
    if (lecturerMap.has(lower)) return lecturerMap.get(lower)!.id;

    const fuzzy = [...lecturerMap.values()].find(
      l =>
        l.fullName.toLowerCase().includes(lower) ||
        lower.includes(l.fullName.toLowerCase())
    );
    if (fuzzy) return fuzzy.id;

    const { title, fullName } = splitLecturerTitle(lecName);
    const created: Lecturer = {
      id: canonicalId,
      title,
      fullName,
      email: `${slug}@knust.edu.gh`,
      departmentId: deptId,
      officeLocation: 'College of Engineering'
    };
    createdLecturers.push(created);
    lecturerMap.set(canonicalId, created);
    lecturerMap.set(lower, created);
    lecturerMap.set(fullName.toLowerCase(), created);
    return created.id;
  };

  // Group by mergedTag if present, or create independent sessions
  const mergedGroups = new Map<string, CsvValidationItem[]>();
  const independentRows: CsvValidationItem[] = [];

  for (const item of validRows) {
    const tag = (item.data.mergedTag as string)?.trim();
    if (tag) {
      if (!mergedGroups.has(tag)) {
        mergedGroups.set(tag, []);
      }
      mergedGroups.get(tag)!.push(item);
    } else {
      independentRows.push(item);
    }
  }

  // 1. Process Independent Rows
  for (const item of independentRows) {
    const d = item.data;
    const courseCode = d.courseCode as string;
    const roomName = d.classroomName as string;
    const dept = resolveDepartment((d.departmentCode as string) || '', (d.studentGroupCode as string) || '');
    const room = resolveClassroom(roomName, d.roomCapacity, 150);
    const course = resolveCourse(courseCode, (d.courseTitle as string) || courseCode, dept.id);
    const lecturerId = resolveLecturer((d.lecturerName as string) || '', dept.id);
    const groupRes = resolveStudentGroup(
      (d.studentGroupCode as string) || '',
      (d.departmentCode as string) || '',
      d.groupPopulation,
      'group-ce-y2'
    );
    const groupId = typeof groupRes === 'string' ? groupRes : groupRes.id;

    sessions.push({
      id: `session-csv-${++seq}-${slugify(courseCode)}-${slugify(groupId)}`,
      title: (d.courseTitle as string) || course.title || courseCode,
      day: (d.day as DayOfWeek) || 'Monday',
      startTime: d.startTime as string,
      endTime: d.endTime as string,
      classroomId: room.id,
      primaryLecturerId: lecturerId,
      courseIds: [course.id],
      studentGroupIds: [groupId],
      status: 'SCHEDULED',
      isMerged: false,
      academicYear: '2026/2027',
      semester: 1
    });
  }

  // 2. Process Merged Groups
  for (const [tag, items] of mergedGroups.entries()) {
    const first = items[0].data;
    const courseIds: string[] = [];
    const groupIds: string[] = [];
    const courseCodes: string[] = [];

    const room = resolveClassroom(first.classroomName as string, first.roomCapacity, 350);
    let primaryDeptId = 'dept-ce';

    for (const item of items) {
      const dept = resolveDepartment(
        (item.data.departmentCode as string) || '',
        (item.data.studentGroupCode as string) || ''
      );
      if (courseIds.length === 0) primaryDeptId = dept.id;

      const code = item.data.courseCode as string;
      const course = resolveCourse(code, (item.data.courseTitle as string) || code, dept.id);
      courseIds.push(course.id);
      courseCodes.push(course.code);

      const groupRes = resolveStudentGroup(
        (item.data.studentGroupCode as string) || '',
        (item.data.departmentCode as string) || '',
        item.data.groupPopulation,
        'group-ce-y1'
      );
      groupIds.push(typeof groupRes === 'string' ? groupRes : groupRes.id);
    }

    const lecturerId = resolveLecturer((first.lecturerName as string) || '', primaryDeptId);
    const uniqueCourseCodes = Array.from(new Set(courseCodes));

    sessions.push({
      id: `session-csv-merged-${++seq}-${slugify(tag)}`,
      title: `Joint ${uniqueCourseCodes.join(' / ')} (${tag})`,
      day: (first.day as DayOfWeek) || 'Monday',
      startTime: first.startTime as string,
      endTime: first.endTime as string,
      classroomId: room.id,
      primaryLecturerId: lecturerId,
      courseIds: Array.from(new Set(courseIds)),
      studentGroupIds: Array.from(new Set(groupIds)),
      status: 'SCHEDULED',
      isMerged: true,
      mergedGroupId: `merged-${tag.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      mergedTitle: `Joint ${uniqueCourseCodes.join(' / ')}`,
      academicYear: '2026/2027',
      semester: 1
    });
  }

  return {
    sessions,
    newCourses,
    newClassrooms,
    createdDepartments,
    createdStudentGroups,
    createdLecturers,
    createdCourses,
    createdClassrooms
  };
}

