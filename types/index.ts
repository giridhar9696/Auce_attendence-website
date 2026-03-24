export type Role = 'student' | 'cr' | 'faculty_admin' | 'super_admin';
export type SessionType = 'regular' | 'extra' | 'remedial';
export type AttendanceStatus = 'present' | 'absent';

export interface Profile {
  id: string; // uuid
  college_id: string;
  name: string;
  email: string | null;
  role: Role;
  section: string | null;
  batch: string | null;
  created_at: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  short_name: string;
  type: 'theory' | 'lab';
  section: string;
  classes_per_week: number;
  created_at: string;
}

export interface Session {
  id: string;
  subject_id: string;
  section: string;
  batch: string | null;
  date: string; // YYYY-MM-DD
  slot: string | null;
  session_type: SessionType;
  is_locked: boolean;
  locked_by: string | null;
  locked_at: string | null;
  created_at: string;
  created_by: string | null;
}

export interface Attendance {
  id: string;
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  marked_by: string | null;
  marked_at: string;
}

export interface AttendanceEdit {
  id: string;
  attendance_id: string;
  previous_status: AttendanceStatus;
  new_status: AttendanceStatus;
  reason: string;
  edited_by: string | null;
  edited_at: string;
}

export interface Notification {
  id: string;
  student_id: string;
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
}
