
export interface Student {
  id: string;
  name: string;
  email: string;
  department: 'Computer Science' | 'Mechanical' | 'Electrical' | 'Business' | 'Design';
  gpa: number;
  attendance: number;
  status: 'Enrolled' | 'Graduated' | 'Suspended';
  enrollmentDate: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
  isThinking?: boolean;
}

export interface DashboardStats {
  totalStudents: number;
  avgGpa: number;
  avgAttendance: number;
  enrollmentByDept: Record<string, number>;
}
