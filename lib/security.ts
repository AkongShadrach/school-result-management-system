export type Role =
  | "SUPER_ADMIN"
  | "PRINCIPAL"
  | "CLASS_TEACHER"
  | "SUBJECT_TEACHER"
  | "PARENT";

export type Permission =
  | "MANAGE_USERS"
  | "MANAGE_STUDENTS"
  | "MANAGE_CLASSES"
  | "MANAGE_SUBJECTS"
  | "ENTER_SCORES"
  | "ENTER_CLASS_ASSESSMENT"
  | "REVIEW_RESULTS"
  | "APPROVE_RESULTS"
  | "PUBLISH_RESULTS"
  | "VIEW_BROADSHEET"
  | "VIEW_PUBLISHED_RESULT";

const rolePermissions: Record<Role, Permission[]> = {
  SUPER_ADMIN: [
    "MANAGE_USERS", "MANAGE_STUDENTS", "MANAGE_CLASSES", "MANAGE_SUBJECTS",
    "ENTER_SCORES", "ENTER_CLASS_ASSESSMENT", "REVIEW_RESULTS",
    "APPROVE_RESULTS", "PUBLISH_RESULTS", "VIEW_BROADSHEET",
  ],
  PRINCIPAL: [
    "REVIEW_RESULTS", "APPROVE_RESULTS", "PUBLISH_RESULTS", "VIEW_BROADSHEET",
  ],
  CLASS_TEACHER: ["ENTER_CLASS_ASSESSMENT", "REVIEW_RESULTS"],
  SUBJECT_TEACHER: ["ENTER_SCORES"],
  PARENT: ["VIEW_PUBLISHED_RESULT"],
};

export function hasPermission(role: Role, permission: Permission) {
  return rolePermissions[role].includes(permission);
}

export type ResultStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "PUBLISHED"
  | "LOCKED";

const transitions: Record<ResultStatus, ResultStatus[]> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["UNDER_REVIEW", "DRAFT"],
  UNDER_REVIEW: ["APPROVED", "SUBMITTED"],
  APPROVED: ["PUBLISHED", "UNDER_REVIEW"],
  PUBLISHED: ["LOCKED"],
  LOCKED: [],
};

export function canTransitionResult(from: ResultStatus, to: ResultStatus) {
  return transitions[from].includes(to);
}

// Prototype helper. Production authorization must also be enforced in Supabase RLS
// using teacher/class/subject assignment records.
export function canTeacherAccessAssignment(
  teacherId: string,
  assignedTeacherId: string,
  subjectId: string,
  assignedSubjectId: string,
  classId: string,
  assignedClassId: string
) {
  return (
    teacherId === assignedTeacherId &&
    subjectId === assignedSubjectId &&
    classId === assignedClassId
  );
}
