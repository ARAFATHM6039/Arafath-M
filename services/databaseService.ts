
import { SYNTHETIC_STUDENTS } from '../constants';
import { Student } from '../types';

export const databaseService = {
  getAllStudents: (): Student[] => {
    return [...SYNTHETIC_STUDENTS];
  },

  filterStudents: (filters: { department?: string; minGpa?: number; status?: string }): Student[] => {
    return SYNTHETIC_STUDENTS.filter(s => {
      let match = true;
      if (filters.department && s.department.toLowerCase() !== filters.department.toLowerCase()) match = false;
      if (filters.minGpa !== undefined && s.gpa < filters.minGpa) match = false;
      if (filters.status && s.status.toLowerCase() !== filters.status.toLowerCase()) match = false;
      return match;
    });
  },

  getStudentById: (id: string): Student | undefined => {
    return SYNTHETIC_STUDENTS.find(s => s.id === id);
  },

  calculateStats: (department?: string) => {
    const students = department 
      ? SYNTHETIC_STUDENTS.filter(s => s.department.toLowerCase() === department.toLowerCase())
      : SYNTHETIC_STUDENTS;
    
    if (students.length === 0) return null;

    const avgGpa = students.reduce((acc, s) => acc + s.gpa, 0) / students.length;
    const avgAttendance = students.reduce((acc, s) => acc + s.attendance, 0) / students.length;
    
    return {
      count: students.length,
      avgGpa: Number(avgGpa.toFixed(2)),
      avgAttendance: Number(avgAttendance.toFixed(1))
    };
  }
};
