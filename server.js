// server.ts
import "dotenv/config";
import express from "express";
import fs3 from "node:fs";
import path3 from "node:path";
import { createServer as createViteServer } from "vite";

// server/dataStore.ts
import fs2 from "node:fs";
import path2 from "node:path";

// src/db/initialData.ts
var INITIAL_DEPARTMENTS = [
  {
    id: "dept-ce",
    code: "CE",
    name: "Computer Engineering",
    faculty: "Faculty of Electrical and Computer Engineering"
  },
  {
    id: "dept-ee",
    code: "EE",
    name: "Electrical and Electronic Engineering",
    faculty: "Faculty of Electrical and Computer Engineering"
  },
  {
    id: "dept-me",
    code: "ME",
    name: "Mechanical Engineering",
    faculty: "Faculty of Mechanical and Chemical Engineering"
  },
  {
    id: "dept-cev",
    code: "CEV",
    name: "Civil Engineering",
    faculty: "Faculty of Civil and Geo Engineering"
  },
  {
    id: "dept-bme",
    code: "BME",
    name: "Biomedical Engineering",
    faculty: "Faculty of Electrical and Computer Engineering"
  },
  {
    id: "dept-che",
    code: "CHE",
    name: "Chemical Engineering",
    faculty: "Faculty of Mechanical and Chemical Engineering"
  },
  {
    id: "dept-mse",
    code: "MSE",
    name: "Materials Science and Engineering",
    faculty: "Faculty of Mechanical and Chemical Engineering"
  },
  {
    id: "dept-age",
    code: "AGE",
    name: "Agricultural Engineering",
    faculty: "Faculty of Civil and Geo Engineering"
  }
];
var INITIAL_STUDENT_GROUPS = [
  {
    id: "group-ce-y1",
    name: "Computer Engineering Year 1",
    code: "CE-Y1",
    departmentId: "dept-ce",
    yearLevel: 1,
    population: 120
  },
  {
    id: "group-ce-y2",
    name: "Computer Engineering Year 2",
    code: "CE-Y2",
    departmentId: "dept-ce",
    yearLevel: 2,
    population: 110
  },
  {
    id: "group-ce-y3",
    name: "Computer Engineering Year 3",
    code: "CE-Y3",
    departmentId: "dept-ce",
    yearLevel: 3,
    population: 95
  },
  {
    id: "group-ee-y1",
    name: "Electrical Engineering Year 1",
    code: "EE-Y1",
    departmentId: "dept-ee",
    yearLevel: 1,
    population: 125
  },
  {
    id: "group-ee-y2",
    name: "Electrical Engineering Year 2",
    code: "EE-Y2",
    departmentId: "dept-ee",
    yearLevel: 2,
    population: 105
  },
  {
    id: "group-me-y2",
    name: "Mechanical Engineering Year 2",
    code: "ME-Y2",
    departmentId: "dept-me",
    yearLevel: 2,
    population: 140
  },
  {
    id: "group-cev-y2",
    name: "Civil Engineering Year 2",
    code: "CEV-Y2",
    departmentId: "dept-cev",
    yearLevel: 2,
    population: 130
  }
];
var INITIAL_COURSES = [
  {
    id: "course-math151",
    code: "MATH 151",
    title: "Applied Mathematics I",
    creditHours: 3,
    departmentId: "dept-ce"
  },
  {
    id: "course-ee151",
    code: "EE 151",
    title: "Applied Electricity & Circuit Theory",
    creditHours: 3,
    departmentId: "dept-ee"
  },
  {
    id: "course-coe251",
    code: "COE 251",
    title: "Data Structures and Algorithms",
    creditHours: 3,
    departmentId: "dept-ce"
  },
  {
    id: "course-ee251",
    code: "EE 251",
    title: "Signals & Systems Analysis",
    creditHours: 3,
    departmentId: "dept-ee"
  },
  {
    id: "course-coe253",
    code: "COE 253",
    title: "Digital Systems & Logic Design",
    creditHours: 3,
    departmentId: "dept-ce"
  },
  {
    id: "course-coe255",
    code: "COE 255",
    title: "Software Engineering Principles",
    creditHours: 3,
    departmentId: "dept-ce"
  },
  {
    id: "course-coe351",
    code: "COE 351",
    title: "Computer Architecture & Organisation",
    creditHours: 3,
    departmentId: "dept-ce"
  },
  {
    id: "course-me251",
    code: "ME 251",
    title: "Applied Thermodynamics I",
    creditHours: 3,
    departmentId: "dept-me"
  },
  {
    id: "course-cev251",
    code: "CEV 251",
    title: "Fluid Mechanics for Civil Engineers",
    creditHours: 3,
    departmentId: "dept-cev"
  }
];
var INITIAL_LECTURERS = [
  {
    id: "lec-boateng",
    title: "Prof.",
    fullName: "Kwame Boateng",
    email: "kboateng.coe@knust.edu.gh",
    phone: "+233 24 411 2233",
    departmentId: "dept-ce",
    officeLocation: "Petroleum Building 3rd Floor, Rm 312"
  },
  {
    id: "lec-frimpong",
    title: "Dr.",
    fullName: "Emmanuel Frimpong",
    email: "efrimpong.elect@knust.edu.gh",
    phone: "+233 20 890 1234",
    departmentId: "dept-ee",
    officeLocation: "Electrical Block, Rm 104"
  },
  {
    id: "lec-agyeiwaa",
    title: "Dr.",
    fullName: "Joyce Agyeiwaa",
    email: "jagyeiwaa.ce@knust.edu.gh",
    phone: "+233 55 332 9988",
    departmentId: "dept-ce",
    officeLocation: "CoE Annex, Rm 205"
  },
  {
    id: "lec-asabere",
    title: "Ing.",
    fullName: "Nana Yaw Asabere",
    email: "nyasabere.me@knust.edu.gh",
    phone: "+233 24 556 7788",
    departmentId: "dept-me",
    officeLocation: "Mechanical Engineering Block, Rm 12"
  },
  {
    id: "lec-mensah",
    title: "Dr.",
    fullName: "Abena Mensah",
    email: "amensah.ee@knust.edu.gh",
    phone: "+233 27 771 2345",
    departmentId: "dept-ee",
    officeLocation: "Electrical Block, Rm 202"
  },
  {
    id: "lec-kwofie",
    title: "Prof.",
    fullName: "Samuel Kwofie",
    email: "skwofie.mse@knust.edu.gh",
    phone: "+233 24 331 4455",
    departmentId: "dept-mse",
    officeLocation: "Materials Engineering Wing, Rm 04"
  },
  {
    id: "lec-osei",
    title: "Dr.",
    fullName: "Kofi Osei-Tutu",
    email: "koseitutu.cev@knust.edu.gh",
    phone: "+233 20 112 3456",
    departmentId: "dept-cev",
    officeLocation: "Civil Engineering Block, Rm 210"
  }
];
var INITIAL_CLASSROOMS = [
  {
    id: "room-great-hall",
    name: "CoE Great Hall",
    building: "College of Engineering Central Complex",
    capacity: 500,
    floor: "Ground Floor",
    hasAirConditioning: true,
    hasProjector: true,
    hasAudioSystem: true,
    notes: "Primary auditorium for combined/merged engineering lectures and faculty events."
  },
  {
    id: "room-pb-001",
    name: "PB 001",
    building: "Petroleum Building",
    capacity: 300,
    floor: "Ground Floor",
    hasAirConditioning: true,
    hasProjector: true,
    hasAudioSystem: true,
    notes: "Equipped with dual multimedia displays and wireless microphones."
  },
  {
    id: "room-pb-002",
    name: "PB 002",
    building: "Petroleum Building",
    capacity: 150,
    floor: "Ground Floor",
    hasAirConditioning: true,
    hasProjector: true,
    hasAudioSystem: false,
    notes: "Mid-sized lecture theatre suited for single-department core lectures."
  },
  {
    id: "room-pb-104",
    name: "PB 104",
    building: "Petroleum Building",
    capacity: 80,
    floor: "First Floor",
    hasAirConditioning: false,
    hasProjector: true,
    hasAudioSystem: false,
    notes: "Tutorial room and seminar hall."
  },
  {
    id: "room-elt-1",
    name: "ELT 1",
    building: "Electrical Block",
    capacity: 220,
    floor: "First Floor",
    hasAirConditioning: true,
    hasProjector: true,
    hasAudioSystem: true,
    notes: "Electrical Lecture Theatre 1."
  },
  {
    id: "room-elt-2",
    name: "ELT 2",
    building: "Electrical Block",
    capacity: 140,
    floor: "Second Floor",
    hasAirConditioning: false,
    hasProjector: true,
    hasAudioSystem: false,
    notes: "Electrical Lecture Theatre 2."
  },
  {
    id: "room-canb-201",
    name: "CANB 201",
    building: "Commercial Area New Block",
    capacity: 180,
    floor: "Second Floor",
    hasAirConditioning: true,
    hasProjector: true,
    hasAudioSystem: true,
    notes: "Well-ventilated modern lecture room near the campus banking square."
  },
  {
    id: "room-clt-1",
    name: "CLT 1",
    building: "Civil Engineering Block",
    capacity: 250,
    floor: "Ground Floor",
    hasAirConditioning: true,
    hasProjector: true,
    hasAudioSystem: true,
    notes: "Civil Lecture Theatre 1."
  },
  {
    id: "room-ccb-aud",
    name: "CCB Auditorium",
    building: "Central Classroom Block",
    capacity: 400,
    floor: "Ground Floor",
    hasAirConditioning: true,
    hasProjector: true,
    hasAudioSystem: true,
    notes: "Centrally located university lecture theatre."
  },
  {
    id: "room-lab-301",
    name: "Lab 301",
    building: "Electrical Block",
    capacity: 60,
    floor: "Third Floor",
    hasAirConditioning: true,
    hasProjector: true,
    hasAudioSystem: false,
    notes: "Hardware laboratory with 40 workstation benches."
  }
];
var INITIAL_LECTURE_SESSIONS = [
  // 1. Merged Class: CE-Y1 (120) + EE-Y1 (125) = 245 students in CoE Great Hall (500 cap)
  {
    id: "session-math151-merged",
    title: "MATH 151 / EE 151 - Joint Applied Mathematics I",
    day: "Monday",
    startTime: "08:00",
    endTime: "10:00",
    classroomId: "room-great-hall",
    primaryLecturerId: "lec-boateng",
    status: "SCHEDULED",
    courseIds: ["course-math151", "course-ee151"],
    studentGroupIds: ["group-ce-y1", "group-ee-y1"],
    isMerged: true,
    mergedGroupId: "merged-joint-math-1",
    mergedTitle: "Joint CE/EE Year 1 Applied Mathematics",
    academicYear: "2026/2027",
    semester: 1
  },
  // 2. Single Department: ME-Y2 (140) in CLT 1
  {
    id: "session-me251",
    day: "Monday",
    startTime: "10:00",
    endTime: "12:00",
    classroomId: "room-clt-1",
    primaryLecturerId: "lec-asabere",
    status: "SCHEDULED",
    courseIds: ["course-me251"],
    studentGroupIds: ["group-me-y2"],
    isMerged: false,
    academicYear: "2026/2027",
    semester: 1
  },
  // 3. Single Department: CE-Y2 in ELT 1 (8:00 - 10:00 Tuesday)
  {
    id: "session-coe253",
    day: "Tuesday",
    startTime: "08:00",
    endTime: "10:00",
    classroomId: "room-elt-1",
    primaryLecturerId: "lec-agyeiwaa",
    status: "SCHEDULED",
    courseIds: ["course-coe253"],
    studentGroupIds: ["group-ce-y2"],
    isMerged: false,
    academicYear: "2026/2027",
    semester: 1
  },
  // 4. Single Department: CE-Y2 in PB 002 (14:00 - 16:00 Tuesday)
  {
    id: "session-coe255-tue",
    day: "Tuesday",
    startTime: "14:00",
    endTime: "16:00",
    classroomId: "room-pb-002",
    primaryLecturerId: "lec-boateng",
    status: "SCHEDULED",
    courseIds: ["course-coe255"],
    studentGroupIds: ["group-ce-y2"],
    isMerged: false,
    academicYear: "2026/2027",
    semester: 1
  },
  // 5. Merged Class: COE 251 & EE 251 (CE-Y2 110 + EE-Y2 105 = 215 students in PB 001, 300 cap)
  {
    id: "session-signals-merged",
    title: "COE 251 / EE 251 - Joint Signals & Systems Fundamentals",
    day: "Wednesday",
    startTime: "10:00",
    endTime: "12:00",
    classroomId: "room-pb-001",
    primaryLecturerId: "lec-mensah",
    status: "SCHEDULED",
    courseIds: ["course-coe251", "course-ee251"],
    studentGroupIds: ["group-ce-y2", "group-ee-y2"],
    isMerged: true,
    mergedGroupId: "merged-joint-signals-2",
    mergedTitle: "Joint CE/EE Year 2 Signals & Systems",
    academicYear: "2026/2027",
    semester: 1
  },
  // 6. Single Department: CE-Y3 in CANB 201 (Thursday 08:00 - 10:00)
  {
    id: "session-coe351",
    day: "Thursday",
    startTime: "08:00",
    endTime: "10:00",
    classroomId: "room-canb-201",
    primaryLecturerId: "lec-boateng",
    status: "SCHEDULED",
    courseIds: ["course-coe351"],
    studentGroupIds: ["group-ce-y3"],
    isMerged: false,
    academicYear: "2026/2027",
    semester: 1
  },
  // 7. Single Department: CEV-Y2 in CLT 1 (Thursday 12:00 - 14:00)
  {
    id: "session-cev251",
    day: "Thursday",
    startTime: "12:00",
    endTime: "14:00",
    classroomId: "room-clt-1",
    primaryLecturerId: "lec-osei",
    status: "SCHEDULED",
    courseIds: ["course-cev251"],
    studentGroupIds: ["group-cev-y2"],
    isMerged: false,
    academicYear: "2026/2027",
    semester: 1
  },
  // 8. Rescheduled Session Example: COE 253 was originally Wed 14:00 in ELT 2, moved to Thursday 14:00 - 16:00 in PB 002
  {
    id: "session-coe253-rescheduled",
    day: "Thursday",
    startTime: "14:00",
    endTime: "16:00",
    classroomId: "room-pb-002",
    primaryLecturerId: "lec-agyeiwaa",
    status: "RESCHEDULED",
    courseIds: ["course-coe253"],
    studentGroupIds: ["group-ce-y2"],
    isMerged: false,
    originalDay: "Wednesday",
    originalStartTime: "14:00",
    originalEndTime: "16:00",
    originalClassroomId: "room-elt-2",
    rescheduledReason: "Laboratory equipment maintenance required in ELT 2 on Wednesday afternoon.",
    rescheduledAt: "2026-11-06T09:30:00Z",
    academicYear: "2026/2027",
    semester: 1
  },
  // 9. Cancelled Session Example: Friday 08:00 - 10:00 COE 255 in PB 002
  {
    id: "session-coe255-cancelled",
    day: "Friday",
    startTime: "08:00",
    endTime: "10:00",
    classroomId: "room-pb-002",
    primaryLecturerId: "lec-boateng",
    status: "CANCELLED",
    courseIds: ["course-coe255"],
    studentGroupIds: ["group-ce-y2"],
    isMerged: false,
    cancellationReason: "Prof. Boateng attending emergency CoE Academic Board accreditation session.",
    cancelledAt: "2026-11-07T16:00:00Z",
    cancelledByUserId: "lec-boateng",
    academicYear: "2026/2027",
    semester: 1
  },
  // 10. Lab session: EE-Y2 in Lab 301 (Friday 10:00 - 12:00)
  {
    id: "session-ee-lab",
    day: "Friday",
    startTime: "10:00",
    endTime: "12:00",
    classroomId: "room-lab-301",
    primaryLecturerId: "lec-frimpong",
    status: "SCHEDULED",
    courseIds: ["course-ee151"],
    studentGroupIds: ["group-ee-y2"],
    isMerged: false,
    academicYear: "2026/2027",
    semester: 1
  }
];
var INITIAL_NOTIFICATIONS = [
  {
    id: "notif-1",
    type: "CANCELLATION",
    title: "Lecture Cancelled: COE 255 Software Engineering",
    message: "The Friday 08:00 - 10:00 lecture for Computer Engineering Year 2 has been cancelled by Prof. Kwame Boateng.",
    timestamp: "2026-11-07T16:00:00Z",
    isRead: false,
    relatedSessionId: "session-coe255-cancelled",
    courseCodes: ["COE 255"],
    targetDepartmentIds: ["dept-ce"],
    targetGroupIds: ["group-ce-y2"],
    authorName: "Prof. Kwame Boateng",
    authorRole: "LECTURER",
    details: {
      originalTime: "Friday 08:00 - 10:00",
      originalRoom: "PB 002",
      reason: "Attending emergency CoE Academic Board accreditation session."
    }
  },
  {
    id: "notif-2",
    type: "RESCHEDULE",
    title: "Lecture Rescheduled: COE 253 Digital Systems",
    message: "COE 253 originally on Wednesday 14:00 - 16:00 in ELT 2 has been moved to Thursday 14:00 - 16:00 in PB 002.",
    timestamp: "2026-11-06T09:30:00Z",
    isRead: false,
    relatedSessionId: "session-coe253-rescheduled",
    courseCodes: ["COE 253"],
    targetDepartmentIds: ["dept-ce"],
    targetGroupIds: ["group-ce-y2"],
    authorName: "Dr. Joyce Agyeiwaa",
    authorRole: "LECTURER",
    details: {
      originalTime: "Wednesday 14:00 - 16:00",
      originalRoom: "ELT 2",
      newTime: "Thursday 14:00 - 16:00",
      newRoom: "PB 002",
      reason: "Laboratory equipment maintenance required in ELT 2 on Wednesday afternoon."
    }
  },
  {
    id: "notif-3",
    type: "MERGED_CLASS",
    title: "Official Merged Class Notice: MATH 151 / EE 151",
    message: "Computer Engineering Y1 and Electrical Engineering Y1 attend Joint Applied Mathematics I together in CoE Great Hall on Mondays 08:00 - 10:00.",
    timestamp: "2026-11-01T08:00:00Z",
    isRead: true,
    relatedSessionId: "session-math151-merged",
    courseCodes: ["MATH 151", "EE 151"],
    targetDepartmentIds: ["dept-ce", "dept-ee"],
    targetGroupIds: ["group-ce-y1", "group-ee-y1"],
    authorName: "Academic Affairs Board",
    authorRole: "ADMIN"
  }
];
var INITIAL_AUDIT_HISTORY = [
  {
    id: "hist-1",
    sessionId: "session-coe255-cancelled",
    action: "CANCELLED",
    timestamp: "2026-11-07T16:00:00Z",
    performedBy: {
      id: "lec-boateng",
      name: "Prof. Kwame Boateng",
      role: "LECTURER"
    },
    details: "Cancelled Friday 08:00 - 10:00 COE 255 lecture in PB 002. Reason: CoE Academic Board meeting."
  },
  {
    id: "hist-2",
    sessionId: "session-coe253-rescheduled",
    action: "RESCHEDULED",
    timestamp: "2026-11-06T09:30:00Z",
    performedBy: {
      id: "lec-agyeiwaa",
      name: "Dr. Joyce Agyeiwaa",
      role: "LECTURER"
    },
    details: "Rescheduled COE 253 from Wednesday 14:00 (ELT 2) to Thursday 14:00 (PB 002)."
  },
  {
    id: "hist-3",
    sessionId: "session-math151-merged",
    action: "MERGED",
    timestamp: "2026-11-01T08:00:00Z",
    performedBy: {
      id: "admin-1",
      name: "Dr. K. A. Mensah (Dean of Engineering)",
      role: "ADMIN"
    },
    details: "Created merged lecture session combining CE-Y1 (120) and EE-Y1 (125) with Prof. Kwame Boateng in CoE Great Hall."
  }
];

// src/services/schedulingEngine.ts
var CAMPUS_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var CAMPUS_OPEN_HOUR = "07:00";
var CAMPUS_CLOSE_HOUR = "20:00";
function timeToMinutes(timeStr) {
  if (!timeStr || !timeStr.includes(":")) return 0;
  const [hours, minutes] = timeStr.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}
function timeRangesOverlap(start1, end1, start2, end2) {
  const s1 = timeToMinutes(start1);
  const e1 = timeToMinutes(end1);
  const s2 = timeToMinutes(start2);
  const e2 = timeToMinutes(end2);
  return s1 < e2 && e1 > s2;
}
function detectConflicts(target, context, excludeSessionId) {
  const issues = [];
  const startMin = timeToMinutes(target.startTime);
  const endMin = timeToMinutes(target.endTime);
  const campusOpenMin = timeToMinutes(CAMPUS_OPEN_HOUR);
  const campusCloseMin = timeToMinutes(CAMPUS_CLOSE_HOUR);
  if (startMin >= endMin) {
    issues.push({
      code: "INVALID_TIME_RANGE",
      severity: "ERROR",
      message: `Invalid time range: Start time (${target.startTime}) must be strictly before end time (${target.endTime}).`,
      suggestedAction: "Please adjust the lecture start or end time."
    });
  }
  if (startMin < campusOpenMin || endMin > campusCloseMin) {
    issues.push({
      code: "INVALID_TIME_RANGE",
      severity: "ERROR",
      message: `Lecture time (${target.startTime} - ${target.endTime}) is outside KNUST campus teaching hours (${CAMPUS_OPEN_HOUR} to ${CAMPUS_CLOSE_HOUR}).`,
      suggestedAction: "Schedule within 07:00 to 20:00."
    });
  }
  const durationMin = endMin - startMin;
  if (durationMin > 0 && durationMin < 30) {
    issues.push({
      code: "INVALID_TIME_RANGE",
      severity: "WARNING",
      message: `Lecture duration is only ${durationMin} minutes. Standard university periods are at least 1 to 2 hours.`,
      suggestedAction: "Verify if a 30-minute lecture slot is intended."
    });
  }
  const classroom = context.classrooms.find((r) => r.id === target.classroomId);
  const participatingGroups = context.studentGroups.filter((g) => target.studentGroupIds.includes(g.id));
  const totalStudentPopulation = participatingGroups.reduce((sum, g) => sum + (g.population || 0), 0);
  if (classroom) {
    if (classroom.capacity < totalStudentPopulation) {
      issues.push({
        code: "CAPACITY_EXCEEDED",
        severity: "ERROR",
        message: `Classroom capacity deficit: ${classroom.name} holds ${classroom.capacity} seats, but the combined student population is ${totalStudentPopulation} (${participatingGroups.map((g) => `${g.code}: ${g.population}`).join(", ")}).`,
        conflictingEntityName: classroom.name,
        suggestedAction: `Select a larger hall such as CoE Great Hall (500 cap) or CCB Auditorium (400 cap) to accommodate ${totalStudentPopulation} students.`
      });
    }
  }
  const activeSessions = context.sessions.filter((s) => {
    if (s.status === "CANCELLED") return false;
    if (excludeSessionId && s.id === excludeSessionId) return false;
    if (target.id && s.id === target.id) return false;
    return true;
  });
  for (const session of activeSessions) {
    if (session.day !== target.day) continue;
    if (!timeRangesOverlap(target.startTime, target.endTime, session.startTime, session.endTime)) {
      continue;
    }
    const isSameMergedGroup = Boolean(target.mergedGroupId) && Boolean(session.mergedGroupId) && target.mergedGroupId === session.mergedGroupId;
    if (isSameMergedGroup) {
      continue;
    }
    const sessionCourseCodes = context.courses.filter((c) => session.courseIds.includes(c.id)).map((c) => c.code);
    if (session.classroomId === target.classroomId) {
      const roomName = classroom?.name || "Classroom";
      issues.push({
        code: "ROOM_OVERLAP",
        severity: "ERROR",
        message: `Classroom conflict: ${roomName} is already occupied by ${sessionCourseCodes.join("/") || "another session"} from ${session.startTime} to ${session.endTime}.`,
        conflictingSessionId: session.id,
        conflictingCourseCodes: sessionCourseCodes,
        conflictingEntityName: roomName,
        suggestedAction: `Choose an alternative classroom or adjust the time slot.`
      });
    }
    if (session.primaryLecturerId === target.primaryLecturerId) {
      const lecturer = context.lecturers.find((l) => l.id === target.primaryLecturerId);
      const lecturerName = lecturer ? `${lecturer.title} ${lecturer.fullName}` : "Lecturer";
      issues.push({
        code: "LECTURER_OVERLAP",
        severity: "ERROR",
        message: `Lecturer schedule conflict: ${lecturerName} is already teaching ${sessionCourseCodes.join("/")} from ${session.startTime} to ${session.endTime}.`,
        conflictingSessionId: session.id,
        conflictingCourseCodes: sessionCourseCodes,
        conflictingEntityName: lecturerName,
        suggestedAction: `Assign another time slot or verify if this is an official merged lecture.`
      });
    }
    const overlappingGroupIds = target.studentGroupIds.filter((gid) => session.studentGroupIds.includes(gid));
    if (overlappingGroupIds.length > 0) {
      const overlappingGroups = context.studentGroups.filter((g) => overlappingGroupIds.includes(g.id));
      const groupNames = overlappingGroups.map((g) => g.name).join(", ");
      issues.push({
        code: "GROUP_OVERLAP",
        severity: "ERROR",
        message: `Student group timetable conflict: ${groupNames} already has ${sessionCourseCodes.join("/")} scheduled from ${session.startTime} to ${session.endTime}.`,
        conflictingSessionId: session.id,
        conflictingCourseCodes: sessionCourseCodes,
        conflictingEntityName: groupNames,
        suggestedAction: `Reschedule to an unoccupied time slot for ${groupNames}.`
      });
    }
  }
  return {
    hasConflicts: issues.some((i) => i.severity === "ERROR"),
    issues
  };
}
function findClassroomAvailability(day, startTime, endTime, requiredCapacity = 0, context, excludeSessionId) {
  const availableClassrooms = [];
  const occupiedClassrooms = [];
  const activeSessions = context.sessions.filter((s) => {
    if (s.status === "CANCELLED") return false;
    if (excludeSessionId && s.id === excludeSessionId) return false;
    return s.day === day && timeRangesOverlap(startTime, endTime, s.startTime, s.endTime);
  });
  const occupiedRoomIds = /* @__PURE__ */ new Map();
  for (const s of activeSessions) {
    occupiedRoomIds.set(s.classroomId, s);
  }
  for (const room of context.classrooms) {
    const occupyingSession = occupiedRoomIds.get(room.id);
    if (occupyingSession) {
      const courseCodes = context.courses.filter((c) => occupyingSession.courseIds.includes(c.id)).map((c) => c.code);
      const lecturer = context.lecturers.find((l) => l.id === occupyingSession.primaryLecturerId);
      occupiedClassrooms.push({
        classroom: room,
        occupiedBy: occupyingSession,
        courseCodes,
        lecturerName: lecturer ? `${lecturer.title} ${lecturer.fullName}` : "Lecturer"
      });
    } else {
      const fitsCapacity = room.capacity >= requiredCapacity;
      const excessSeats = room.capacity - requiredCapacity;
      availableClassrooms.push({
        classroom: room,
        fitsCapacity,
        excessSeats
      });
    }
  }
  availableClassrooms.sort((a, b) => {
    if (a.fitsCapacity && !b.fitsCapacity) return -1;
    if (!a.fitsCapacity && b.fitsCapacity) return 1;
    return a.classroom.capacity - b.classroom.capacity;
  });
  return {
    availableClassrooms,
    occupiedClassrooms
  };
}

// src/services/csvParser.ts
function parseCsvText(csvText) {
  const lines = csvText.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0);
  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }
  const splitCsvLine = (line) => {
    const result = [];
    let cur = "";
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
      } else if (char === "," && !inQuotes) {
        result.push(cur.trim());
        cur = "";
      } else {
        cur += char;
      }
    }
    result.push(cur.trim());
    return result;
  };
  const headers = splitCsvLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = splitCsvLine(lines[i]);
    const rowObj = {};
    headers.forEach((h, idx) => {
      rowObj[h] = values[idx] || "";
    });
    rows.push(rowObj);
  }
  return { headers, rows };
}
function autoDetectColumnMapping(headers) {
  const findMatch = (candidates) => {
    const match = headers.find((h) => {
      const lower = h.toLowerCase().replace(/[^a-z0-9]/g, "");
      return candidates.some((c) => lower.includes(c));
    });
    return match || "";
  };
  return {
    courseCode: findMatch(["coursecode", "code", "course_code", "course"]),
    courseTitle: findMatch(["title", "coursetitle", "coursename", "name", "subject"]),
    departmentCode: findMatch(["dept", "department", "programme", "program"]),
    lecturerName: findMatch(["lecturer", "instructor", "teacher", "prof", "staff"]),
    studentGroupCode: findMatch(["group", "studentgroup", "class", "batch", "year", "level"]),
    groupPopulation: findMatch(["size", "population", "students", "count"]),
    day: findMatch(["day", "weekday"]),
    startTime: findMatch(["start", "starttime", "from"]),
    endTime: findMatch(["end", "endtime", "to"]),
    classroomName: findMatch(["room", "classroom", "hall", "venue", "location", "theatre"]),
    roomCapacity: findMatch(["roomcapacity", "hallcapacity", "venuecapacity", "capacity"]),
    mergedTag: findMatch(["merged", "mergedwith", "joint", "combined", "grouptag", "mergeid"])
  };
}
function validateCsvRows(rows, mapping, context) {
  const validatedItems = [];
  const seenSignatures = /* @__PURE__ */ new Set();
  rows.forEach((row, index) => {
    const messages = [];
    let status = "VALID";
    const courseCode = (mapping.courseCode ? row[mapping.courseCode] : "")?.trim() || "";
    const courseTitle = (mapping.courseTitle ? row[mapping.courseTitle] : "")?.trim() || "";
    const dept = (mapping.departmentCode ? row[mapping.departmentCode] : "")?.trim() || "";
    const lecturer = (mapping.lecturerName ? row[mapping.lecturerName] : "")?.trim() || "";
    const group = (mapping.studentGroupCode ? row[mapping.studentGroupCode] : "")?.trim() || "";
    const groupPop = (mapping.groupPopulation ? row[mapping.groupPopulation] : "")?.trim() || "";
    const day = (mapping.day ? row[mapping.day] : "")?.trim() || "";
    const startTime = (mapping.startTime ? row[mapping.startTime] : "")?.trim() || "";
    const endTime = (mapping.endTime ? row[mapping.endTime] : "")?.trim() || "";
    const room = (mapping.classroomName ? row[mapping.classroomName] : "")?.trim() || "";
    const roomCap = (mapping.roomCapacity ? row[mapping.roomCapacity] : "")?.trim() || "";
    const mergedTag = (mapping.mergedTag ? row[mapping.mergedTag] : "")?.trim() || "";
    if (!courseCode) {
      messages.push("Missing required Course Code.");
      status = "ERROR";
    }
    if (!day) {
      messages.push("Missing required Day.");
      status = "ERROR";
    }
    if (!startTime || !endTime) {
      messages.push("Missing Start Time or End Time.");
      status = "ERROR";
    }
    if (!room) {
      messages.push("Missing Classroom/Hall venue.");
      status = "ERROR";
    }
    const normalizedDay = CAMPUS_DAYS.find(
      (d) => d.toLowerCase() === day.toLowerCase()
    );
    if (day && !normalizedDay) {
      messages.push(`Invalid day "${day}". Must be Monday through Saturday.`);
      status = "ERROR";
    }
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (startTime && !timeRegex.test(startTime)) {
      messages.push(`Invalid start time "${startTime}". Use HH:MM 24-hr format (e.g. 08:00).`);
      status = "ERROR";
    }
    if (endTime && !timeRegex.test(endTime)) {
      messages.push(`Invalid end time "${endTime}". Use HH:MM 24-hr format (e.g. 10:00).`);
      status = "ERROR";
    }
    if (timeRegex.test(startTime) && timeRegex.test(endTime)) {
      const sMin = timeToMinutes(startTime);
      const eMin = timeToMinutes(endTime);
      if (sMin >= eMin) {
        messages.push(`Start time (${startTime}) cannot be after or equal to end time (${endTime}).`);
        status = "ERROR";
      }
    }
    const recordSignature = `${courseCode}_${group}_${day}_${startTime}_${endTime}_${room}`.toUpperCase();
    if (seenSignatures.has(recordSignature)) {
      messages.push(`Duplicate lecture record found in CSV file.`);
      status = "ERROR";
    } else {
      seenSignatures.add(recordSignature);
    }
    if (courseCode) {
      const courseMatch = context.courses.find(
        (c) => c.code.toLowerCase() === courseCode.toLowerCase()
      );
      if (!courseMatch) {
        messages.push(`Course "${courseCode}" does not match registered catalog; will be auto-registered.`);
        if (status !== "ERROR") status = "WARNING";
      }
    }
    if (dept && context.departments) {
      const deptMatch = context.departments.find(
        (d) => d.code.toLowerCase() === dept.toLowerCase() || d.name.toLowerCase() === dept.toLowerCase() || d.name.toLowerCase().includes(dept.toLowerCase()) || dept.toLowerCase().includes(d.name.toLowerCase())
      );
      if (!deptMatch) {
        messages.push(`Department "${dept}" not directly matched; will be auto-registered.`);
        if (status !== "ERROR") status = "WARNING";
      }
    }
    if (room) {
      const roomMatch = context.classrooms.find(
        (r) => r.name.toLowerCase() === room.toLowerCase()
      );
      if (!roomMatch) {
        messages.push(`Classroom "${room}" not currently in database; will be auto-created.`);
        if (status !== "ERROR") status = "WARNING";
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
function inferKnustFaculty(deptNameOrCode) {
  const lower = deptNameOrCode.toLowerCase();
  if (lower.includes("computer") || lower.includes("electrical") || lower.includes("telecom") || lower.includes("biomedical")) {
    return "Faculty of Electrical and Computer Engineering";
  }
  if (lower.includes("civil") || lower.includes("geomatic") || lower.includes("geological") || lower.includes("agric")) {
    return "Faculty of Civil and Geo Engineering";
  }
  return "Faculty of Mechanical and Chemical Engineering";
}
function inferBuildingName(roomName) {
  const upper = roomName.toUpperCase();
  if (upper.startsWith("PB")) return "Petroleum Building (PB)";
  if (upper.startsWith("NEB")) return "New Engineering Block (NEB)";
  if (upper.startsWith("FOSS")) return "FOSS Lecture Complex";
  if (upper === "ENG AUDIT") return "College of Engineering Auditorium";
  if (upper === "VSLA" || upper === "VCR") return "Central Engineering Lecture Complex";
  if (upper === "LT" || upper === "ECR" || upper === "D/E") return "Engineering Drawing & Lecture Wing";
  if (upper.includes("LAB") || upper.includes("PRACTICAL")) return "College of Engineering Laboratories";
  if (upper === "PROJECT") return "Departmental Project Studios";
  return "College of Engineering";
}
function splitLecturerTitle(rawName) {
  const trimmed = rawName.trim();
  const titleMatch = trimmed.match(/^(Prof\.|Dr\.|Ing\.|Mr\.|Mrs\.|Ms\.)\s+(.+)$/i);
  if (titleMatch) {
    return { title: titleMatch[1], fullName: titleMatch[2].trim() };
  }
  return { title: "Lecturer", fullName: trimmed };
}
function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
}
function convertCsvToSessions(validatedItems, context, options) {
  const sessions = [];
  const validRows = validatedItems.filter((v) => v.status !== "ERROR");
  const freshCatalog = Boolean(options?.freshCatalog);
  const newCourses = [];
  const newClassrooms = [];
  const createdDepartments = [];
  const createdStudentGroups = [];
  const createdLecturers = [];
  const createdCourses = [];
  const createdClassrooms = [];
  const baseDepts = freshCatalog ? [] : context.departments;
  const baseGroups = freshCatalog ? [] : context.studentGroups;
  const baseLecturers = freshCatalog ? [] : context.lecturers;
  const baseCourses = freshCatalog ? [] : context.courses;
  const baseRooms = freshCatalog ? [] : context.classrooms;
  const deptMap = /* @__PURE__ */ new Map();
  baseDepts.forEach((d) => {
    deptMap.set(d.id, d);
    deptMap.set(d.code.toLowerCase(), d);
    deptMap.set(d.name.toLowerCase(), d);
  });
  const groupMap = /* @__PURE__ */ new Map();
  baseGroups.forEach((g) => {
    groupMap.set(g.id, g);
    groupMap.set(g.code.toLowerCase(), g);
    groupMap.set(`group-${slugify(g.code)}`, g);
  });
  const lecturerMap = /* @__PURE__ */ new Map();
  baseLecturers.forEach((l) => {
    lecturerMap.set(l.id, l);
    lecturerMap.set(l.fullName.toLowerCase(), l);
    lecturerMap.set(`${l.title} ${l.fullName}`.toLowerCase(), l);
    lecturerMap.set(`lec-${slugify(l.fullName)}`, l);
    lecturerMap.set(`lec-${slugify(`${l.title} ${l.fullName}`)}`, l);
  });
  const courseMap = /* @__PURE__ */ new Map();
  baseCourses.forEach((c) => {
    courseMap.set(c.id, c);
    courseMap.set(c.code.toLowerCase(), c);
    courseMap.set(`course-${slugify(c.code)}`, c);
  });
  const roomMap = /* @__PURE__ */ new Map();
  baseRooms.forEach((r) => {
    roomMap.set(r.id, r);
    roomMap.set(r.name.toLowerCase(), r);
    roomMap.set(`room-${slugify(r.name)}`, r);
  });
  let seq = 0;
  const resolveDepartment = (rawDept, rawGroupCode) => {
    const deptStr = rawDept.trim();
    const groupPrefix = rawGroupCode.includes("-") ? rawGroupCode.split("-")[0].trim() : "";
    if (groupPrefix && deptMap.has(groupPrefix.toLowerCase())) {
      return deptMap.get(groupPrefix.toLowerCase());
    }
    if (deptStr && deptMap.has(deptStr.toLowerCase())) {
      return deptMap.get(deptStr.toLowerCase());
    }
    if (deptStr && !groupPrefix) {
      const lower = deptStr.toLowerCase();
      const fuzzy = [...deptMap.values()].find(
        (d) => d.name.toLowerCase() === lower || lower.length >= 6 && d.name.toLowerCase().startsWith(lower)
      );
      if (fuzzy) return fuzzy;
    }
    const code = (groupPrefix || deptStr.slice(0, 4) || "GEN").toUpperCase();
    const name = deptStr || `${code} Engineering`;
    const id = `dept-${slugify(code)}`;
    if (deptMap.has(id)) return deptMap.get(id);
    const created = {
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
  const resolveStudentGroup = (rawGroupCode, rawDept, rawPop, fallbackId) => {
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
    const created = {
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
  const resolveClassroom = (rawRoomName, rawCap, defaultCap) => {
    const rName = rawRoomName.trim();
    const canonicalId = `room-${slugify(rName)}`;
    const existing = roomMap.get(rName.toLowerCase()) || roomMap.get(canonicalId);
    if (existing) return existing;
    const parsedCap = Number(rawCap);
    const capacity = Number.isFinite(parsedCap) && parsedCap > 0 ? parsedCap : defaultCap;
    const created = {
      id: canonicalId,
      name: rName,
      building: inferBuildingName(rName),
      capacity,
      hasAirConditioning: capacity >= 200 || rName.toUpperCase().startsWith("NEB") || rName.toUpperCase().startsWith("PB"),
      hasProjector: rName.toUpperCase() !== "PROJECT" && rName.toUpperCase() !== "TBA",
      hasAudioSystem: capacity >= 200
    };
    createdClassrooms.push(created);
    newClassrooms.push({ name: rName, capacity });
    roomMap.set(canonicalId, created);
    roomMap.set(rName.toLowerCase(), created);
    return created;
  };
  const resolveCourse = (rawCode, rawTitle, deptId) => {
    const cCode = rawCode.trim();
    const canonicalId = `course-${slugify(cCode)}`;
    const existing = courseMap.get(cCode.toLowerCase()) || courseMap.get(canonicalId);
    if (existing) return existing;
    const title = rawTitle.trim() || cCode;
    const created = {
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
  const resolveLecturer = (rawLecturerName, deptId) => {
    const lecName = rawLecturerName.trim();
    if (!lecName) {
      return baseLecturers[0]?.id || "lec-boateng";
    }
    const lower = lecName.toLowerCase();
    const slug = slugify(lecName);
    const canonicalId = `lec-${slug}`;
    if (lecturerMap.has(canonicalId)) return lecturerMap.get(canonicalId).id;
    if (lecturerMap.has(lower)) return lecturerMap.get(lower).id;
    const fuzzy = [...lecturerMap.values()].find(
      (l) => l.fullName.toLowerCase().includes(lower) || lower.includes(l.fullName.toLowerCase())
    );
    if (fuzzy) return fuzzy.id;
    const { title, fullName } = splitLecturerTitle(lecName);
    const created = {
      id: canonicalId,
      title,
      fullName,
      email: `${slug}@knust.edu.gh`,
      departmentId: deptId,
      officeLocation: "College of Engineering"
    };
    createdLecturers.push(created);
    lecturerMap.set(canonicalId, created);
    lecturerMap.set(lower, created);
    lecturerMap.set(fullName.toLowerCase(), created);
    return created.id;
  };
  const mergedGroups = /* @__PURE__ */ new Map();
  const independentRows = [];
  for (const item of validRows) {
    const tag = item.data.mergedTag?.trim();
    if (tag) {
      if (!mergedGroups.has(tag)) {
        mergedGroups.set(tag, []);
      }
      mergedGroups.get(tag).push(item);
    } else {
      independentRows.push(item);
    }
  }
  for (const item of independentRows) {
    const d = item.data;
    const courseCode = d.courseCode;
    const roomName = d.classroomName;
    const dept = resolveDepartment(d.departmentCode || "", d.studentGroupCode || "");
    const room = resolveClassroom(roomName, d.roomCapacity, 150);
    const course = resolveCourse(courseCode, d.courseTitle || courseCode, dept.id);
    const lecturerId = resolveLecturer(d.lecturerName || "", dept.id);
    const groupRes = resolveStudentGroup(
      d.studentGroupCode || "",
      d.departmentCode || "",
      d.groupPopulation,
      "group-ce-y2"
    );
    const groupId = typeof groupRes === "string" ? groupRes : groupRes.id;
    sessions.push({
      id: `session-csv-${++seq}-${slugify(courseCode)}-${slugify(groupId)}`,
      title: d.courseTitle || course.title || courseCode,
      day: d.day || "Monday",
      startTime: d.startTime,
      endTime: d.endTime,
      classroomId: room.id,
      primaryLecturerId: lecturerId,
      courseIds: [course.id],
      studentGroupIds: [groupId],
      status: "SCHEDULED",
      isMerged: false,
      academicYear: "2026/2027",
      semester: 1
    });
  }
  for (const [tag, items] of mergedGroups.entries()) {
    const first = items[0].data;
    const courseIds = [];
    const groupIds = [];
    const courseCodes = [];
    const room = resolveClassroom(first.classroomName, first.roomCapacity, 350);
    let primaryDeptId = "dept-ce";
    for (const item of items) {
      const dept = resolveDepartment(
        item.data.departmentCode || "",
        item.data.studentGroupCode || ""
      );
      if (courseIds.length === 0) primaryDeptId = dept.id;
      const code = item.data.courseCode;
      const course = resolveCourse(code, item.data.courseTitle || code, dept.id);
      courseIds.push(course.id);
      courseCodes.push(course.code);
      const groupRes = resolveStudentGroup(
        item.data.studentGroupCode || "",
        item.data.departmentCode || "",
        item.data.groupPopulation,
        "group-ce-y1"
      );
      groupIds.push(typeof groupRes === "string" ? groupRes : groupRes.id);
    }
    const lecturerId = resolveLecturer(first.lecturerName || "", primaryDeptId);
    const uniqueCourseCodes = Array.from(new Set(courseCodes));
    sessions.push({
      id: `session-csv-merged-${++seq}-${slugify(tag)}`,
      title: `Joint ${uniqueCourseCodes.join(" / ")} (${tag})`,
      day: first.day || "Monday",
      startTime: first.startTime,
      endTime: first.endTime,
      classroomId: room.id,
      primaryLecturerId: lecturerId,
      courseIds: Array.from(new Set(courseIds)),
      studentGroupIds: Array.from(new Set(groupIds)),
      status: "SCHEDULED",
      isMerged: true,
      mergedGroupId: `merged-${tag.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
      mergedTitle: `Joint ${uniqueCourseCodes.join(" / ")}`,
      academicYear: "2026/2027",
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

// server/auth.ts
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
var DATA_DIR = path.resolve(process.cwd(), "data");
var AUTH_FILE = path.resolve(DATA_DIR, "auth-state.json");
if (!AUTH_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error("Invalid auth storage path configuration.");
}
var SESSION_TTL_MS = 8 * 60 * 60 * 1e3;
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 448 });
  }
}
function constantTimeStringEqual(a, b) {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}
function generateSessionIdCode(prefix, rawLabel) {
  const slug = rawLabel.toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 8) || "USER";
  const entropy = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${slug}-${entropy}`;
}
var AuthManager = class {
  constructor(initialGroups, initialLecturers) {
    this.activeTokens = /* @__PURE__ */ new Map();
    this.loginAttempts = /* @__PURE__ */ new Map();
    this.state = this.loadState();
    this.syncEntities(initialGroups, initialLecturers);
  }
  loadState() {
    ensureDataDir();
    if (fs.existsSync(AUTH_FILE)) {
      try {
        const raw = fs.readFileSync(AUTH_FILE, "utf8");
        const parsed = JSON.parse(raw);
        return {
          adminSalt: parsed.adminSalt,
          adminHash: parsed.adminHash,
          adminClaimedAt: parsed.adminClaimedAt,
          studentSessions: parsed.studentSessions || {},
          lecturerSessions: parsed.lecturerSessions || {}
        };
      } catch {
      }
    }
    return {
      studentSessions: {},
      lecturerSessions: {}
    };
  }
  saveState() {
    ensureDataDir();
    const tmpFile = `${AUTH_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(this.state, null, 2), { mode: 384 });
    fs.renameSync(tmpFile, AUTH_FILE);
  }
  syncEntities(groups, lecturers) {
    let changed = false;
    for (const g of groups) {
      if (!this.state.studentSessions[g.id]) {
        this.state.studentSessions[g.id] = {
          entityId: g.id,
          role: "STUDENT",
          code: `${g.code} (${g.name})`,
          departmentId: g.departmentId,
          sessionId: generateSessionIdCode("STU", g.code),
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        changed = true;
      } else if (this.state.studentSessions[g.id].code !== `${g.code} (${g.name})`) {
        this.state.studentSessions[g.id].code = `${g.code} (${g.name})`;
        this.state.studentSessions[g.id].departmentId = g.departmentId;
        changed = true;
      }
    }
    for (const l of lecturers) {
      if (!this.state.lecturerSessions[l.id]) {
        this.state.lecturerSessions[l.id] = {
          entityId: l.id,
          role: "LECTURER",
          code: `${l.title ? l.title + " " : ""}${l.fullName}`.trim(),
          departmentId: l.departmentId,
          sessionId: generateSessionIdCode("LEC", l.fullName.split(" ").pop() || l.id),
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        changed = true;
      } else {
        const display = `${l.title ? l.title + " " : ""}${l.fullName}`.trim();
        if (this.state.lecturerSessions[l.id].code !== display) {
          this.state.lecturerSessions[l.id].code = display;
          this.state.lecturerSessions[l.id].departmentId = l.departmentId;
          changed = true;
        }
      }
    }
    if (changed) {
      this.saveState();
    }
  }
  isAdminConfigured() {
    const envCode = (process.env.ADMIN_ACCESS_CODE || "").trim();
    if (envCode.length >= 8) return true;
    return Boolean(this.state.adminHash && this.state.adminSalt);
  }
  claimAdminPasscode(passcode) {
    if (this.isAdminConfigured()) {
      return { success: false, error: "Administrator passcode is already configured." };
    }
    const clean = passcode.trim();
    if (clean.length < 8) {
      return { success: false, error: "Administrator passcode must be at least 8 characters." };
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(clean, salt, 64).toString("hex");
    this.state.adminSalt = salt;
    this.state.adminHash = hash;
    this.state.adminClaimedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.saveState();
    return { success: true };
  }
  verifyAdminPasscode(passcode) {
    const envCode = (process.env.ADMIN_ACCESS_CODE || "").trim();
    if (envCode.length >= 8 && constantTimeStringEqual(passcode.trim(), envCode)) {
      return true;
    }
    if (this.state.adminSalt && this.state.adminHash) {
      const derived = crypto.scryptSync(passcode.trim(), this.state.adminSalt, 64);
      const expected = Buffer.from(this.state.adminHash, "hex");
      if (derived.length === expected.length && crypto.timingSafeEqual(derived, expected)) {
        return true;
      }
    }
    return false;
  }
  checkRateLimit(clientKey) {
    const now = Date.now();
    const record = this.loginAttempts.get(clientKey);
    if (!record || now > record.resetAt) {
      return { allowed: true };
    }
    if (record.count >= 15) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((record.resetAt - now) / 1e3))
      };
    }
    return { allowed: true };
  }
  recordFailedAttempt(clientKey) {
    const now = Date.now();
    const record = this.loginAttempts.get(clientKey);
    if (!record || now > record.resetAt) {
      this.loginAttempts.set(clientKey, { count: 1, resetAt: now + 5 * 60 * 1e3 });
    } else {
      record.count += 1;
    }
  }
  clearAttempts(clientKey) {
    this.loginAttempts.delete(clientKey);
  }
  loginWithAdminPasscode(passcode) {
    if (!this.isAdminConfigured()) {
      return { success: false, error: "Administrator setup required before signing in." };
    }
    if (!this.verifyAdminPasscode(passcode)) {
      return { success: false, error: "Invalid administrator passcode." };
    }
    const token = crypto.randomBytes(32).toString("hex");
    const now = Date.now();
    const session = {
      token,
      role: "ADMIN",
      entityId: "admin-1",
      displayName: "College Academic Affairs Administrator",
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS
    };
    this.activeTokens.set(token, session);
    return { success: true, session };
  }
  loginWithSessionId(rawSessionId, expectedRole) {
    const normalized = rawSessionId.trim().toUpperCase();
    if (!normalized || normalized.length < 6) {
      return { success: false, error: "Please enter a valid KNUST Session ID." };
    }
    let matchedRecord = null;
    if (!expectedRole || expectedRole === "STUDENT") {
      for (const rec of Object.values(this.state.studentSessions)) {
        if (constantTimeStringEqual(normalized, rec.sessionId.toUpperCase())) {
          matchedRecord = rec;
        }
      }
    }
    if (!matchedRecord && (!expectedRole || expectedRole === "LECTURER")) {
      for (const rec of Object.values(this.state.lecturerSessions)) {
        if (constantTimeStringEqual(normalized, rec.sessionId.toUpperCase())) {
          matchedRecord = rec;
        }
      }
    }
    if (!matchedRecord) {
      return {
        success: false,
        error: "Session ID not recognized. Verify your issued ID with College Academic Affairs."
      };
    }
    const token = crypto.randomBytes(32).toString("hex");
    const now = Date.now();
    const session = {
      token,
      role: matchedRecord.role,
      entityId: matchedRecord.entityId,
      displayName: matchedRecord.code,
      departmentId: matchedRecord.departmentId,
      sessionIdHint: matchedRecord.sessionId,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS
    };
    this.activeTokens.set(token, session);
    return { success: true, session };
  }
  verifyToken(token) {
    if (!token) return null;
    const session = this.activeTokens.get(token);
    if (!session) return null;
    if (Date.now() > session.expiresAt) {
      this.activeTokens.delete(token);
      return null;
    }
    return session;
  }
  revokeToken(token) {
    if (token) {
      this.activeTokens.delete(token);
    }
  }
  listAllSessionIds() {
    return {
      students: Object.values(this.state.studentSessions).sort((a, b) => a.code.localeCompare(b.code)),
      lecturers: Object.values(this.state.lecturerSessions).sort((a, b) => a.code.localeCompare(b.code))
    };
  }
  rotateSessionId(role, entityId) {
    const bucket = role === "STUDENT" ? this.state.studentSessions : this.state.lecturerSessions;
    const existing = bucket[entityId];
    if (!existing) return null;
    const label = role === "STUDENT" ? existing.code.split(" ")[0] : existing.code.split(" ").pop() || entityId;
    existing.sessionId = generateSessionIdCode(role === "STUDENT" ? "STU" : "LEC", label);
    existing.rotatedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.saveState();
    for (const [token, sess] of this.activeTokens.entries()) {
      if (sess.role === role && sess.entityId === entityId) {
        this.activeTokens.delete(token);
      }
    }
    return existing;
  }
};

// server/dataStore.ts
var DATA_DIR2 = path2.resolve(process.cwd(), "data");
var STORE_FILE = path2.resolve(DATA_DIR2, "schedule-store.json");
var DRAFT4_CSV_PATH = path2.resolve(process.cwd(), "public", "KNUST_CoE_Draft4_First_Semester_2026_2027.csv");
if (!STORE_FILE.startsWith(DATA_DIR2 + path2.sep)) {
  throw new Error("Invalid store file path.");
}
function dedupeById(items, fallback) {
  if (!Array.isArray(items)) return fallback;
  const map = /* @__PURE__ */ new Map();
  for (const item of items) {
    if (item && item.id && !map.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}
function createInitialDataset() {
  return {
    departments: [...INITIAL_DEPARTMENTS],
    studentGroups: [...INITIAL_STUDENT_GROUPS],
    courses: [...INITIAL_COURSES],
    lecturers: [...INITIAL_LECTURERS],
    classrooms: [...INITIAL_CLASSROOMS],
    lectureSessions: [...INITIAL_LECTURE_SESSIONS],
    notifications: [...INITIAL_NOTIFICATIONS],
    auditHistory: [...INITIAL_AUDIT_HISTORY]
  };
}
var ServerScheduleStore = class {
  constructor() {
    this.data = this.loadStore();
    this.auth = new AuthManager(this.data.studentGroups, this.data.lecturers);
  }
  loadStore() {
    if (!fs2.existsSync(DATA_DIR2)) {
      fs2.mkdirSync(DATA_DIR2, { recursive: true, mode: 448 });
    }
    if (fs2.existsSync(STORE_FILE)) {
      try {
        const raw = fs2.readFileSync(STORE_FILE, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed.departments && parsed.lectureSessions && parsed.classrooms) {
          return {
            departments: dedupeById(parsed.departments, INITIAL_DEPARTMENTS),
            studentGroups: dedupeById(parsed.studentGroups, INITIAL_STUDENT_GROUPS),
            courses: dedupeById(parsed.courses, INITIAL_COURSES),
            lecturers: dedupeById(parsed.lecturers, INITIAL_LECTURERS),
            classrooms: dedupeById(parsed.classrooms, INITIAL_CLASSROOMS),
            lectureSessions: dedupeById(parsed.lectureSessions, INITIAL_LECTURE_SESSIONS),
            notifications: Array.isArray(parsed.notifications) ? parsed.notifications : INITIAL_NOTIFICATIONS,
            auditHistory: Array.isArray(parsed.auditHistory) ? parsed.auditHistory : INITIAL_AUDIT_HISTORY
          };
        }
      } catch {
      }
    }
    const fresh = createInitialDataset();
    this.saveStore(fresh);
    return fresh;
  }
  saveStore(target = this.data) {
    if (!fs2.existsSync(DATA_DIR2)) {
      fs2.mkdirSync(DATA_DIR2, { recursive: true, mode: 448 });
    }
    const tmpFile = `${STORE_FILE}.tmp`;
    fs2.writeFileSync(tmpFile, JSON.stringify(target), { mode: 384 });
    fs2.renameSync(tmpFile, STORE_FILE);
  }
  getContext() {
    return {
      sessions: this.data.lectureSessions,
      classrooms: this.data.classrooms,
      lecturers: this.data.lecturers,
      studentGroups: this.data.studentGroups,
      courses: this.data.courses,
      departments: this.data.departments
    };
  }
  /**
   * Returns strictly scoped payload based on authenticated session role and entityId.
   * Students receive ONLY their group's sessions, notifications, and directly referenced metadata.
   * Lecturers receive ONLY their assigned sessions (room availability is queried via dedicated API).
   * Admins receive the full College of Engineering dataset.
   */
  getScopedBootstrap(session) {
    if (session.role === "ADMIN") {
      return this.data;
    }
    if (session.role === "STUDENT") {
      const groupId = session.entityId;
      const myGroup = this.data.studentGroups.find((g) => g.id === groupId);
      const allCourseMap = new Map(this.data.courses.map((c) => [c.id, c]));
      const rawStudentSessions = this.data.lectureSessions.filter(
        (s) => s.studentGroupIds.includes(groupId)
      );
      const scopedSessions2 = rawStudentSessions.map((s) => {
        let visibleCourseIds = s.courseIds;
        if (s.isMerged && s.courseIds.length > 1 && myGroup) {
          const deptCourses = s.courseIds.filter(
            (cid) => allCourseMap.get(cid)?.departmentId === myGroup.departmentId
          );
          visibleCourseIds = deptCourses.length > 0 ? deptCourses : [s.courseIds[0]];
        }
        const primaryCourse = allCourseMap.get(visibleCourseIds[0]);
        const cleanTitle = s.isMerged && primaryCourse ? primaryCourse.title : s.title && !/\bjoint\b|\bmerged\b/i.test(s.title) ? s.title : primaryCourse?.title;
        return {
          ...s,
          title: cleanTitle,
          courseIds: visibleCourseIds,
          studentGroupIds: [groupId],
          isMerged: false,
          mergedGroupId: void 0,
          mergedTitle: void 0
        };
      });
      const courseIdSet = new Set(scopedSessions2.flatMap((s) => s.courseIds));
      const roomIdSet = /* @__PURE__ */ new Set();
      const lecturerIdSet = /* @__PURE__ */ new Set();
      const sessionIdSet2 = /* @__PURE__ */ new Set();
      for (const s of scopedSessions2) {
        sessionIdSet2.add(s.id);
        roomIdSet.add(s.classroomId);
        if (s.originalClassroomId) roomIdSet.add(s.originalClassroomId);
        lecturerIdSet.add(s.primaryLecturerId);
        s.secondaryLecturerIds?.forEach((id) => lecturerIdSet.add(id));
      }
      const scopedCourses = this.data.courses.filter((c) => courseIdSet.has(c.id));
      const deptIdSet = new Set(scopedCourses.map((c) => c.departmentId));
      if (myGroup) deptIdSet.add(myGroup.departmentId);
      const scopedLecturers = this.data.lecturers.filter((l) => lecturerIdSet.has(l.id)).map((l) => ({
        id: l.id,
        title: l.title,
        fullName: l.fullName,
        email: l.email,
        departmentId: l.departmentId,
        officeLocation: l.officeLocation
      }));
      const scopedClassrooms = this.data.classrooms.filter((r) => roomIdSet.has(r.id));
      const scopedGroups = myGroup ? [myGroup] : [];
      const scopedDepartments = this.data.departments.filter((d) => deptIdSet.has(d.id));
      const scopedCourseCodeSet = new Set(scopedCourses.map((c) => c.code));
      const scopedNotifications2 = this.data.notifications.filter(
        (n) => n.type !== "MERGED_CLASS" && (n.targetGroupIds.length === 0 || n.targetGroupIds.includes(groupId))
      ).map((n) => {
        const matchingCodes = n.courseCodes.filter((code) => scopedCourseCodeSet.has(code));
        return {
          ...n,
          courseCodes: matchingCodes.length > 0 ? matchingCodes : n.courseCodes.slice(0, 1),
          targetDepartmentIds: myGroup ? [myGroup.departmentId] : [],
          targetGroupIds: n.targetGroupIds.includes(groupId) ? [groupId] : []
        };
      });
      const scopedAudit2 = this.data.auditHistory.filter(
        (a) => sessionIdSet2.has(a.sessionId) && a.action !== "MERGED"
      );
      return {
        departments: scopedDepartments,
        studentGroups: scopedGroups,
        courses: scopedCourses,
        lecturers: scopedLecturers,
        classrooms: scopedClassrooms,
        lectureSessions: scopedSessions2,
        notifications: scopedNotifications2,
        auditHistory: scopedAudit2
      };
    }
    const lecturerId = session.entityId;
    const scopedSessions = this.data.lectureSessions.filter(
      (s) => s.primaryLecturerId === lecturerId || s.secondaryLecturerIds?.includes(lecturerId)
    );
    const sessionIdSet = new Set(scopedSessions.map((s) => s.id));
    const currentLecturer = this.data.lecturers.find((l) => l.id === lecturerId);
    const scopedNotifications = this.data.notifications.filter(
      (n) => n.relatedSessionId && sessionIdSet.has(n.relatedSessionId) || n.authorName.includes(currentLecturer?.fullName || "__none__")
    );
    const scopedAudit = this.data.auditHistory.filter(
      (a) => a.performedBy.id === lecturerId || sessionIdSet.has(a.sessionId)
    );
    return {
      departments: this.data.departments,
      studentGroups: this.data.studentGroups,
      courses: this.data.courses,
      lecturers: currentLecturer ? [currentLecturer] : [],
      classrooms: this.data.classrooms,
      lectureSessions: scopedSessions,
      notifications: scopedNotifications,
      auditHistory: scopedAudit
    };
  }
  getClassroomAvailability(params) {
    const result = findClassroomAvailability(
      params.day,
      params.startTime,
      params.endTime,
      params.requiredCapacity,
      this.getContext(),
      params.excludeSessionId
    );
    if (params.includeBookerDetails) {
      return result;
    }
    return {
      availableClassrooms: result.availableClassrooms,
      occupiedClassrooms: result.occupiedClassrooms.map((item) => ({
        classroom: item.classroom,
        occupiedBy: {
          id: item.occupiedBy.id,
          day: item.occupiedBy.day,
          startTime: item.occupiedBy.startTime,
          endTime: item.occupiedBy.endTime,
          classroomId: item.occupiedBy.classroomId
        },
        courseCodes: item.courseCodes,
        lecturerName: item.lecturerName
      }))
    };
  }
  validateReschedule(sessionId, params, auth) {
    const session = this.data.lectureSessions.find((s) => s.id === sessionId);
    if (!session) {
      return { success: false, error: "Lecture session not found.", status: 404 };
    }
    if (auth.role !== "ADMIN" && session.primaryLecturerId !== auth.entityId) {
      return { success: false, error: "Forbidden: You can only reschedule your own assigned classes.", status: 403 };
    }
    const conflictResult = detectConflicts(
      {
        id: session.id,
        day: params.day,
        startTime: params.startTime,
        endTime: params.endTime,
        classroomId: params.classroomId,
        primaryLecturerId: session.primaryLecturerId,
        studentGroupIds: session.studentGroupIds,
        courseIds: session.courseIds,
        isMerged: session.isMerged,
        mergedGroupId: session.mergedGroupId
      },
      this.getContext(),
      session.id
    );
    return { success: true, conflictResult };
  }
  cancelLectureSession(sessionId, reason, auth) {
    const idx = this.data.lectureSessions.findIndex((s) => s.id === sessionId);
    if (idx === -1) return { success: false, error: "Lecture session not found.", status: 404 };
    const session = this.data.lectureSessions[idx];
    if (auth.role !== "ADMIN" && session.primaryLecturerId !== auth.entityId) {
      return {
        success: false,
        error: "Unauthorized: Lecturers can only cancel their own assigned lecture sessions.",
        status: 403
      };
    }
    if (session.status === "CANCELLED") {
      return { success: false, error: "Lecture session is already cancelled.", status: 400 };
    }
    const actor = { id: auth.entityId, name: auth.displayName, role: auth.role };
    this.data.lectureSessions[idx] = {
      ...session,
      status: "CANCELLED",
      cancellationReason: reason,
      cancelledAt: (/* @__PURE__ */ new Date()).toISOString(),
      cancelledByUserId: auth.entityId
    };
    const room = this.data.classrooms.find((r) => r.id === session.classroomId);
    const courses = this.data.courses.filter((c) => session.courseIds.includes(c.id));
    const courseCodes = courses.map((c) => c.code);
    this.data.auditHistory.unshift({
      id: `hist-${Date.now()}`,
      sessionId: session.id,
      action: "CANCELLED",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      performedBy: actor,
      details: `Cancelled ${courseCodes.join("/") || "Lecture"} on ${session.day} ${session.startTime}-${session.endTime} (${room?.name || "Room"}). Reason: ${reason}`,
      previousState: { status: session.status },
      newState: { status: "CANCELLED", cancellationReason: reason }
    });
    this.data.notifications.unshift({
      id: `notif-${Date.now()}`,
      type: "CANCELLATION",
      title: `Lecture Cancelled: ${courseCodes.join(" / ")}`,
      message: `${courseCodes.join(" / ")} scheduled on ${session.day} at ${session.startTime} - ${session.endTime} (${room?.name || "Classroom"}) has been cancelled.`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      isRead: false,
      relatedSessionId: session.id,
      courseCodes,
      targetDepartmentIds: courses.map((c) => c.departmentId),
      targetGroupIds: session.studentGroupIds,
      authorName: actor.name,
      authorRole: actor.role,
      details: {
        originalTime: `${session.day} ${session.startTime} - ${session.endTime}`,
        originalRoom: room?.name || "Room",
        reason
      }
    });
    this.saveStore();
    return { success: true };
  }
  rescheduleLectureSession(params, auth) {
    const idx = this.data.lectureSessions.findIndex((s) => s.id === params.sessionId);
    if (idx === -1) return { success: false, error: "Lecture session not found.", status: 404 };
    const session = this.data.lectureSessions[idx];
    if (auth.role !== "ADMIN" && session.primaryLecturerId !== auth.entityId) {
      return {
        success: false,
        error: "Unauthorized: Lecturers can only reschedule their own assigned lecture sessions.",
        status: 403
      };
    }
    const conflictResult = detectConflicts(
      {
        id: session.id,
        day: params.newDay,
        startTime: params.newStartTime,
        endTime: params.newEndTime,
        classroomId: params.newClassroomId,
        primaryLecturerId: session.primaryLecturerId,
        studentGroupIds: session.studentGroupIds,
        courseIds: session.courseIds,
        isMerged: session.isMerged,
        mergedGroupId: session.mergedGroupId
      },
      this.getContext(),
      session.id
    );
    if (conflictResult.hasConflicts) {
      return {
        success: false,
        conflictResult,
        error: "Cannot reschedule: Conflicts were detected with the proposed time or classroom.",
        status: 409
      };
    }
    const oldDay = session.originalDay || session.day;
    const oldStartTime = session.originalStartTime || session.startTime;
    const oldEndTime = session.originalEndTime || session.endTime;
    const oldClassroomId = session.originalClassroomId || session.classroomId;
    const oldRoom = this.data.classrooms.find((r) => r.id === session.classroomId);
    const newRoom = this.data.classrooms.find((r) => r.id === params.newClassroomId);
    const courses = this.data.courses.filter((c) => session.courseIds.includes(c.id));
    const courseCodes = courses.map((c) => c.code);
    const actor = { id: auth.entityId, name: auth.displayName, role: auth.role };
    this.data.lectureSessions[idx] = {
      ...session,
      day: params.newDay,
      startTime: params.newStartTime,
      endTime: params.newEndTime,
      classroomId: params.newClassroomId,
      status: "RESCHEDULED",
      originalDay: oldDay,
      originalStartTime: oldStartTime,
      originalEndTime: oldEndTime,
      originalClassroomId: oldClassroomId,
      rescheduledReason: params.reason,
      rescheduledAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.data.auditHistory.unshift({
      id: `hist-${Date.now()}`,
      sessionId: session.id,
      action: "RESCHEDULED",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      performedBy: actor,
      details: `Rescheduled ${courseCodes.join("/")} from ${oldDay} ${oldStartTime}-${oldEndTime} (${oldRoom?.name}) to ${params.newDay} ${params.newStartTime}-${params.newEndTime} (${newRoom?.name}). Reason: ${params.reason}`,
      previousState: {
        day: session.day,
        startTime: session.startTime,
        endTime: session.endTime,
        classroomId: session.classroomId
      },
      newState: {
        day: params.newDay,
        startTime: params.newStartTime,
        endTime: params.newEndTime,
        classroomId: params.newClassroomId
      }
    });
    this.data.notifications.unshift({
      id: `notif-${Date.now()}`,
      type: "RESCHEDULE",
      title: `Lecture Rescheduled: ${courseCodes.join(" / ")}`,
      message: `${courseCodes.join(" / ")} has been moved to ${params.newDay} at ${params.newStartTime} - ${params.newEndTime} in ${newRoom?.name || "Classroom"}.`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      isRead: false,
      relatedSessionId: session.id,
      courseCodes,
      targetDepartmentIds: courses.map((c) => c.departmentId),
      targetGroupIds: session.studentGroupIds,
      authorName: actor.name,
      authorRole: actor.role,
      details: {
        originalTime: `${oldDay} ${oldStartTime} - ${oldEndTime}`,
        originalRoom: oldRoom?.name || "Room",
        newTime: `${params.newDay} ${params.newStartTime} - ${params.newEndTime}`,
        newRoom: newRoom?.name || "Room",
        reason: params.reason
      }
    });
    this.saveStore();
    return { success: true };
  }
  createLectureSession(params, auth) {
    if (auth.role !== "ADMIN") {
      return { success: false, error: "Only administrators can create or merge timetable sessions.", status: 403 };
    }
    const mergedGroupId = params.isMerged ? `merged-${Date.now()}-${Math.random().toString(36).substring(2, 6)}` : void 0;
    const conflictResult = detectConflicts(
      {
        day: params.day,
        startTime: params.startTime,
        endTime: params.endTime,
        classroomId: params.classroomId,
        primaryLecturerId: params.primaryLecturerId,
        studentGroupIds: params.studentGroupIds,
        courseIds: params.courseIds,
        isMerged: params.isMerged,
        mergedGroupId
      },
      this.getContext()
    );
    if (conflictResult.hasConflicts) {
      return {
        success: false,
        conflictResult,
        error: "Scheduling conflict detected with existing lectures, room capacity, or times.",
        status: 409
      };
    }
    const newSession = {
      id: `session-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: params.title || params.mergedTitle,
      day: params.day,
      startTime: params.startTime,
      endTime: params.endTime,
      classroomId: params.classroomId,
      primaryLecturerId: params.primaryLecturerId,
      courseIds: params.courseIds,
      studentGroupIds: params.studentGroupIds,
      status: "SCHEDULED",
      isMerged: Boolean(params.isMerged),
      mergedGroupId,
      mergedTitle: params.mergedTitle,
      academicYear: "2026/2027",
      semester: 1
    };
    this.data.lectureSessions.push(newSession);
    const courses = this.data.courses.filter((c) => params.courseIds.includes(c.id));
    const room = this.data.classrooms.find((r) => r.id === params.classroomId);
    const actor = { id: auth.entityId, name: auth.displayName, role: auth.role };
    this.data.auditHistory.unshift({
      id: `hist-${Date.now()}`,
      sessionId: newSession.id,
      action: params.isMerged ? "MERGED" : "CREATED",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      performedBy: actor,
      details: `Scheduled ${courses.map((c) => c.code).join("/")} on ${params.day} ${params.startTime}-${params.endTime} in ${room?.name}${params.isMerged ? " (Merged Class)" : ""}`
    });
    if (params.isMerged) {
      this.data.notifications.unshift({
        id: `notif-${Date.now()}`,
        type: "MERGED_CLASS",
        title: `Merged Class Scheduled: ${courses.map((c) => c.code).join(" / ")}`,
        message: `${params.mergedTitle || "Combined Lecture"} scheduled on ${params.day} ${params.startTime} - ${params.endTime} in ${room?.name}.`,
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        isRead: false,
        relatedSessionId: newSession.id,
        courseCodes: courses.map((c) => c.code),
        targetDepartmentIds: courses.map((c) => c.departmentId),
        targetGroupIds: params.studentGroupIds,
        authorName: actor.name,
        authorRole: actor.role
      });
    }
    this.saveStore();
    return { success: true, session: newSession };
  }
  addClassroom(classroom) {
    const id = `room-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newRoom = { ...classroom, id };
    this.data.classrooms.push(newRoom);
    this.saveStore();
    return newRoom;
  }
  updateClassroom(id, updates) {
    const idx = this.data.classrooms.findIndex((r) => r.id === id);
    if (idx === -1) return false;
    this.data.classrooms[idx] = { ...this.data.classrooms[idx], ...updates, id };
    this.saveStore();
    return true;
  }
  deleteClassroom(id) {
    const activeUse = this.data.lectureSessions.find(
      (s) => s.classroomId === id && s.status !== "CANCELLED"
    );
    if (activeUse) {
      return {
        success: false,
        error: "Cannot delete classroom: It is currently assigned to an active lecture session."
      };
    }
    this.data.classrooms = this.data.classrooms.filter((r) => r.id !== id);
    this.saveStore();
    return { success: true };
  }
  markNotificationAsRead(id, auth) {
    const notif = this.data.notifications.find((n) => n.id === id);
    if (!notif) return;
    if (auth.role === "STUDENT" && notif.targetGroupIds.length > 0 && !notif.targetGroupIds.includes(auth.entityId)) {
      return;
    }
    notif.isRead = true;
    this.saveStore();
  }
  markAllNotificationsAsRead(auth) {
    for (const notif of this.data.notifications) {
      if (auth.role === "STUDENT" && notif.targetGroupIds.length > 0 && !notif.targetGroupIds.includes(auth.entityId)) {
        continue;
      }
      notif.isRead = true;
    }
    this.saveStore();
  }
  commitImportedCsv(csvText, mappingOverride, replaceExisting, auth) {
    const { headers, rows } = parseCsvText(csvText);
    if (headers.length === 0 || rows.length === 0) {
      return { success: false, error: "The CSV payload contains no data rows." };
    }
    const mapping = mappingOverride || autoDetectColumnMapping(headers);
    const context = this.getContext();
    const validationItems = validateCsvRows(rows, mapping, context);
    const conversion = convertCsvToSessions(validationItems, context, {
      freshCatalog: replaceExisting
    });
    if (conversion.sessions.length === 0) {
      return { success: false, error: "No valid rows could be imported from this CSV." };
    }
    const upsertById = (existing, incoming) => {
      const map = new Map(existing.map((item) => [item.id, item]));
      incoming.forEach((item) => {
        if (!map.has(item.id)) map.set(item.id, item);
      });
      return Array.from(map.values());
    };
    if (replaceExisting) {
      this.data.departments = conversion.createdDepartments.length > 0 ? upsertById([], conversion.createdDepartments) : this.data.departments;
      this.data.studentGroups = conversion.createdStudentGroups.length > 0 ? upsertById([], conversion.createdStudentGroups) : this.data.studentGroups;
      this.data.lecturers = conversion.createdLecturers.length > 0 ? upsertById([], conversion.createdLecturers) : this.data.lecturers;
      this.data.courses = conversion.createdCourses.length > 0 ? upsertById([], conversion.createdCourses) : this.data.courses;
      this.data.classrooms = conversion.createdClassrooms.length > 0 ? upsertById([], conversion.createdClassrooms) : this.data.classrooms;
      this.data.lectureSessions = upsertById([], conversion.sessions);
      this.data.notifications = [];
    } else {
      this.data.departments = upsertById(this.data.departments, conversion.createdDepartments);
      this.data.studentGroups = upsertById(this.data.studentGroups, conversion.createdStudentGroups);
      this.data.lecturers = upsertById(this.data.lecturers, conversion.createdLecturers);
      this.data.courses = upsertById(this.data.courses, conversion.createdCourses);
      this.data.classrooms = upsertById(this.data.classrooms, conversion.createdClassrooms);
      this.data.lectureSessions = upsertById(this.data.lectureSessions, conversion.sessions);
    }
    this.data.auditHistory.unshift({
      id: `hist-${Date.now()}`,
      sessionId: "batch-import",
      action: "IMPORT",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      performedBy: { id: auth.entityId, name: auth.displayName, role: auth.role },
      details: `${replaceExisting ? "Replaced dataset with" : "Imported"} ${conversion.sessions.length} lecture sessions (${conversion.createdCourses.length} courses, ${conversion.createdClassrooms.length} classrooms, ${conversion.createdStudentGroups.length} student groups) from CSV.`
    });
    this.auth.syncEntities(this.data.studentGroups, this.data.lecturers);
    this.saveStore();
    return { success: true, importedCount: conversion.sessions.length };
  }
  importOfficialDraft4(auth) {
    if (!fs2.existsSync(DRAFT4_CSV_PATH)) {
      return { success: false, error: "Official Draft 4 CSV file was not found on the server." };
    }
    const csvText = fs2.readFileSync(DRAFT4_CSV_PATH, "utf8");
    return this.commitImportedCsv(csvText, void 0, true, auth);
  }
  resetToSampleData() {
    this.data = createInitialDataset();
    this.auth.syncEntities(this.data.studentGroups, this.data.lecturers);
    this.saveStore();
  }
};

// server.ts
var PORT = Number(process.env.PORT) || 3e3;
var IS_PROD = process.env.NODE_ENV === "production";
var store = new ServerScheduleStore();
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return void 0;
  return header.slice(7).trim();
}
function getClientIp(req) {
  return (req.ip || req.socket.remoteAddress || "unknown").toString();
}
function isValidTime24h(val) {
  return typeof val === "string" && /^([01]\d|2[0-3]):([0-5]\d)$/.test(val.trim());
}
function isValidDay(val) {
  return typeof val === "string" && CAMPUS_DAYS.includes(val);
}
function toSafeAuthUser(session) {
  return {
    role: session.role,
    entityId: session.entityId,
    displayName: session.displayName,
    departmentId: session.departmentId,
    sessionIdHint: session.sessionIdHint
  };
}
function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  const session = store.auth.verifyToken(token);
  if (!session) {
    return res.status(401).json({ error: "Authentication required. Sign in with your KNUST Session ID." });
  }
  req.auth = session;
  next();
}
function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.auth) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({ error: "Access denied for your account role." });
    }
    next();
  };
}
async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "5mb" }));
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    next();
  });
  app.get("/api/auth/status", (_req, res) => {
    res.json({
      adminConfigured: store.auth.isAdminConfigured()
    });
  });
  app.post("/api/auth/admin/claim", (req, res) => {
    const clientIp = getClientIp(req);
    const rate = store.auth.checkRateLimit(`claim:${clientIp}`);
    if (!rate.allowed) {
      return res.status(429).json({
        error: `Too many setup attempts. Try again in ${rate.retryAfterSeconds} seconds.`
      });
    }
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode : "";
    const claimResult = store.auth.claimAdminPasscode(passcode);
    if (!claimResult.success) {
      store.auth.recordFailedAttempt(`claim:${clientIp}`);
      return res.status(400).json({ error: claimResult.error });
    }
    const loginResult = store.auth.loginWithAdminPasscode(passcode);
    if (!loginResult.success || !loginResult.session) {
      return res.status(500).json({ error: "Administrator setup succeeded but sign-in failed." });
    }
    store.auth.clearAttempts(`claim:${clientIp}`);
    res.json({
      token: loginResult.session.token,
      user: toSafeAuthUser(loginResult.session)
    });
  });
  app.post("/api/auth/login", (req, res) => {
    const clientIp = getClientIp(req);
    const rate = store.auth.checkRateLimit(`login:${clientIp}`);
    if (!rate.allowed) {
      return res.status(429).json({
        error: `Too many sign-in attempts. Wait ${rate.retryAfterSeconds} seconds.`
      });
    }
    const mode = req.body?.mode;
    if (mode === "ADMIN") {
      const passcode = typeof req.body?.passcode === "string" ? req.body.passcode : "";
      const result = store.auth.loginWithAdminPasscode(passcode);
      if (!result.success || !result.session) {
        store.auth.recordFailedAttempt(`login:${clientIp}`);
        return res.status(401).json({ error: result.error || "Invalid credentials." });
      }
      store.auth.clearAttempts(`login:${clientIp}`);
      return res.json({
        token: result.session.token,
        user: toSafeAuthUser(result.session)
      });
    }
    if (mode === "STUDENT" || mode === "LECTURER" || mode === "SESSION_ID") {
      const sessionId = typeof req.body?.sessionId === "string" ? req.body.sessionId : "";
      const expectedRole = mode === "STUDENT" || mode === "LECTURER" ? mode : void 0;
      const result = store.auth.loginWithSessionId(sessionId, expectedRole);
      if (!result.success || !result.session) {
        store.auth.recordFailedAttempt(`login:${clientIp}`);
        return res.status(401).json({ error: result.error || "Invalid Session ID." });
      }
      store.auth.clearAttempts(`login:${clientIp}`);
      return res.json({
        token: result.session.token,
        user: toSafeAuthUser(result.session)
      });
    }
    return res.status(400).json({ error: "Unsupported authentication mode." });
  });
  app.get("/api/auth/me", requireAuth, (req, res) => {
    res.json({ user: toSafeAuthUser(req.auth) });
  });
  app.post("/api/auth/logout", (req, res) => {
    const token = extractBearerToken(req);
    store.auth.revokeToken(token);
    res.json({ success: true });
  });
  app.get("/api/bootstrap", requireAuth, (req, res) => {
    const scoped = store.getScopedBootstrap(req.auth);
    res.json({
      user: toSafeAuthUser(req.auth),
      data: scoped
    });
  });
  app.post(
    "/api/availability/classrooms",
    requireAuth,
    requireRoles("LECTURER", "ADMIN"),
    (req, res) => {
      const { day, startTime, endTime, requiredCapacity, excludeSessionId } = req.body || {};
      if (!isValidDay(day) || !isValidTime24h(startTime) || !isValidTime24h(endTime)) {
        return res.status(400).json({ error: "Valid day and 24-hour startTime/endTime are required." });
      }
      const cap = Number(requiredCapacity);
      const safeCap = Number.isFinite(cap) && cap >= 0 ? Math.min(cap, 5e3) : 0;
      const availability = store.getClassroomAvailability({
        day,
        startTime,
        endTime,
        requiredCapacity: safeCap,
        excludeSessionId: typeof excludeSessionId === "string" ? excludeSessionId : void 0,
        includeBookerDetails: req.auth.role === "ADMIN"
      });
      res.json(availability);
    }
  );
  app.post(
    "/api/sessions/:id/cancel",
    requireAuth,
    requireRoles("LECTURER", "ADMIN"),
    (req, res) => {
      const sessionId = String(req.params.id || "");
      const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
      if (!reason || reason.length > 500) {
        return res.status(400).json({ error: "A concise cancellation reason (1-500 characters) is required." });
      }
      const result = store.cancelLectureSession(sessionId, reason, req.auth);
      if (!result.success) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json({
        success: true,
        data: store.getScopedBootstrap(req.auth)
      });
    }
  );
  app.post(
    "/api/sessions/:id/validate-reschedule",
    requireAuth,
    requireRoles("LECTURER", "ADMIN"),
    (req, res) => {
      const sessionId = String(req.params.id || "");
      const { day, startTime, endTime, classroomId } = req.body || {};
      if (!isValidDay(day) || !isValidTime24h(startTime) || !isValidTime24h(endTime) || typeof classroomId !== "string" || !classroomId) {
        return res.status(400).json({ error: "Valid day, startTime, endTime, and classroomId are required." });
      }
      const result = store.validateReschedule(
        sessionId,
        { day, startTime, endTime, classroomId },
        req.auth
      );
      if (!result.success) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.conflictResult);
    }
  );
  app.post(
    "/api/sessions/:id/reschedule",
    requireAuth,
    requireRoles("LECTURER", "ADMIN"),
    (req, res) => {
      const sessionId = String(req.params.id || "");
      const { newDay, newStartTime, newEndTime, newClassroomId, reason } = req.body || {};
      if (!isValidDay(newDay) || !isValidTime24h(newStartTime) || !isValidTime24h(newEndTime) || typeof newClassroomId !== "string" || !newClassroomId.trim()) {
        return res.status(400).json({ error: "Valid day, time range, and classroomId are required." });
      }
      const cleanReason = typeof reason === "string" ? reason.trim() : "";
      if (!cleanReason || cleanReason.length > 500) {
        return res.status(400).json({ error: "A concise rescheduling reason is required." });
      }
      const result = store.rescheduleLectureSession(
        {
          sessionId,
          newDay,
          newStartTime,
          newEndTime,
          newClassroomId: newClassroomId.trim(),
          reason: cleanReason
        },
        req.auth
      );
      if (!result.success) {
        return res.status(result.status || 400).json({
          error: result.error,
          conflictResult: result.conflictResult
        });
      }
      res.json({
        success: true,
        data: store.getScopedBootstrap(req.auth)
      });
    }
  );
  app.post("/api/notifications/:id/read", requireAuth, (req, res) => {
    store.markNotificationAsRead(String(req.params.id || ""), req.auth);
    res.json({ success: true, data: store.getScopedBootstrap(req.auth) });
  });
  app.post("/api/notifications/read-all", requireAuth, (req, res) => {
    store.markAllNotificationsAsRead(req.auth);
    res.json({ success: true, data: store.getScopedBootstrap(req.auth) });
  });
  app.post(
    "/api/sessions",
    requireAuth,
    requireRoles("ADMIN"),
    (req, res) => {
      const {
        title,
        day,
        startTime,
        endTime,
        classroomId,
        primaryLecturerId,
        courseIds,
        studentGroupIds,
        isMerged,
        mergedTitle
      } = req.body || {};
      if (!isValidDay(day) || !isValidTime24h(startTime) || !isValidTime24h(endTime) || typeof classroomId !== "string" || typeof primaryLecturerId !== "string" || !Array.isArray(courseIds) || !Array.isArray(studentGroupIds) || courseIds.length === 0 || studentGroupIds.length === 0) {
        return res.status(400).json({ error: "Complete lecture session parameters are required." });
      }
      const result = store.createLectureSession(
        {
          title: typeof title === "string" ? title.trim() : void 0,
          day,
          startTime,
          endTime,
          classroomId,
          primaryLecturerId,
          courseIds: courseIds.map(String),
          studentGroupIds: studentGroupIds.map(String),
          isMerged: Boolean(isMerged),
          mergedTitle: typeof mergedTitle === "string" ? mergedTitle.trim() : void 0
        },
        req.auth
      );
      if (!result.success) {
        return res.status(result.status || 400).json({
          error: result.error,
          conflictResult: result.conflictResult
        });
      }
      res.status(201).json({
        success: true,
        session: result.session,
        data: store.getScopedBootstrap(req.auth)
      });
    }
  );
  app.post(
    "/api/classrooms",
    requireAuth,
    requireRoles("ADMIN"),
    (req, res) => {
      const { name, building, capacity, floor, hasAirConditioning, hasProjector, hasAudioSystem, notes } = req.body || {};
      const cap = Number(capacity);
      if (typeof name !== "string" || !name.trim() || typeof building !== "string" || !building.trim() || !Number.isFinite(cap) || cap < 1) {
        return res.status(400).json({ error: "Valid classroom name, building, and positive capacity are required." });
      }
      const room = store.addClassroom({
        name: name.trim(),
        building: building.trim(),
        capacity: Math.round(cap),
        floor: typeof floor === "string" ? floor.trim() : "Ground Floor",
        hasAirConditioning: Boolean(hasAirConditioning),
        hasProjector: Boolean(hasProjector),
        hasAudioSystem: Boolean(hasAudioSystem),
        notes: typeof notes === "string" ? notes.trim() : ""
      });
      res.status(201).json({ success: true, classroom: room, data: store.getScopedBootstrap(req.auth) });
    }
  );
  app.patch(
    "/api/classrooms/:id",
    requireAuth,
    requireRoles("ADMIN"),
    (req, res) => {
      const id = String(req.params.id || "");
      const { name, building, capacity, floor, hasAirConditioning, hasProjector, hasAudioSystem, notes } = req.body || {};
      const updates = {};
      if (typeof name === "string" && name.trim()) updates.name = name.trim();
      if (typeof building === "string" && building.trim()) updates.building = building.trim();
      if (capacity !== void 0) {
        const cap = Number(capacity);
        if (!Number.isFinite(cap) || cap < 1) {
          return res.status(400).json({ error: "Capacity must be a positive integer." });
        }
        updates.capacity = Math.round(cap);
      }
      if (typeof floor === "string") updates.floor = floor.trim();
      if (typeof hasAirConditioning === "boolean") updates.hasAirConditioning = hasAirConditioning;
      if (typeof hasProjector === "boolean") updates.hasProjector = hasProjector;
      if (typeof hasAudioSystem === "boolean") updates.hasAudioSystem = hasAudioSystem;
      if (typeof notes === "string") updates.notes = notes.trim();
      const ok = store.updateClassroom(id, updates);
      if (!ok) return res.status(404).json({ error: "Classroom not found." });
      res.json({ success: true, data: store.getScopedBootstrap(req.auth) });
    }
  );
  app.delete(
    "/api/classrooms/:id",
    requireAuth,
    requireRoles("ADMIN"),
    (req, res) => {
      const id = String(req.params.id || "");
      const result = store.deleteClassroom(id);
      if (!result.success) {
        return res.status(409).json({ error: result.error });
      }
      res.json({ success: true, data: store.getScopedBootstrap(req.auth) });
    }
  );
  app.post(
    "/api/import/csv",
    requireAuth,
    requireRoles("ADMIN"),
    (req, res) => {
      const csvText = typeof req.body?.csvText === "string" ? req.body.csvText : "";
      const replaceExisting = req.body?.replaceExisting !== false;
      const mapping = req.body?.mapping;
      if (!csvText.trim()) {
        return res.status(400).json({ error: "CSV content is required." });
      }
      const result = store.commitImportedCsv(csvText, mapping, replaceExisting, req.auth);
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }
      res.json({
        success: true,
        importedCount: result.importedCount,
        data: store.getScopedBootstrap(req.auth)
      });
    }
  );
  app.post(
    "/api/import/draft4",
    requireAuth,
    requireRoles("ADMIN"),
    (req, res) => {
      const result = store.importOfficialDraft4(req.auth);
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }
      res.json({
        success: true,
        importedCount: result.importedCount,
        data: store.getScopedBootstrap(req.auth)
      });
    }
  );
  app.post(
    "/api/reset",
    requireAuth,
    requireRoles("ADMIN"),
    (req, res) => {
      store.resetToSampleData();
      res.json({ success: true, data: store.getScopedBootstrap(req.auth) });
    }
  );
  app.get(
    "/api/admin/session-ids",
    requireAuth,
    requireRoles("ADMIN"),
    (_req, res) => {
      res.json(store.auth.listAllSessionIds());
    }
  );
  app.post(
    "/api/admin/session-ids/rotate",
    requireAuth,
    requireRoles("ADMIN"),
    (req, res) => {
      const { role, entityId } = req.body || {};
      if (role !== "STUDENT" && role !== "LECTURER" || typeof entityId !== "string" || !entityId.trim()) {
        return res.status(400).json({ error: "Valid role (STUDENT | LECTURER) and entityId are required." });
      }
      const updated = store.auth.rotateSessionId(role, entityId.trim());
      if (!updated) {
        return res.status(404).json({ error: "Target student cohort or lecturer was not found." });
      }
      res.json({ success: true, record: updated });
    }
  );
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path3.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith("/api/")) {
        return res.status(404).json({ error: "API endpoint not found." });
      }
      const indexHtml = path3.join(distDir, "index.html");
      if (fs3.existsSync(indexHtml)) {
        return res.sendFile(indexHtml);
      }
      next();
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`KNUST Smart Class Scheduling server running on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNUST College of Engineering Sample Data (Clearly labelled temporary demonstration dataset)
 */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNUST Smart Class Scheduling System - Core Scheduling Engine
 * Implements strict conflict detection, merged session logic, capacity checks, and free period detection.
 */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNUST Smart Class Scheduling System - CSV Timetable Parser & Validation Engine
 * Flexible column mapper, error detector, duplicate detector, and merged-group tagger.
 */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNUST Smart Class Scheduling System - Server Authentication & Session ID Registry
 * Implements scrypt passcode hashing, constant-time Session ID verification,
 * opaque bearer tokens, and strict server-side RBAC.
 */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNUST Smart Class Scheduling System - Server-Side Authoritative Data Store
 * Persists timetable data under ./data/schedule-store.json, enforces RBAC data scoping,
 * and validates all scheduling mutations on the server.
 */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KNUST Smart Class Scheduling System - Production Express Server
 * Enforces Session ID & Administrator authentication, strict role-based data scoping,
 * conflict-checked mutations, and serves the Vite React application on port 3000.
 */
