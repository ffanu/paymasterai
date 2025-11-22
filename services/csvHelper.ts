
import { AttendanceRecord, User } from "../types";

export const exportAttendanceCSV = (attendance: AttendanceRecord[], users: User[], month: string) => {
  const headers = ['Employee ID', 'Name', 'Month', 'Working Days', 'Absent Days'];
  const rows = users.map(u => {
    const record = attendance.find(a => a.employeeId === u.id && a.month === month);
    return [
      u.id,
      u.name,
      month,
      record?.workingDays || 22,
      record?.absentDays || 0
    ];
  });

  const csvContent = [
    headers.join(','),
    ...rows.map(r => r.join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `attendance_${month}.csv`;
  link.click();
};

export const parseAttendanceCSV = async (file: File): Promise<Partial<AttendanceRecord>[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n').slice(1); // Skip header
      const records: Partial<AttendanceRecord>[] = [];

      lines.forEach(line => {
        if (!line.trim()) return;
        const [empId, , month, working, absent] = line.split(',');
        records.push({
          employeeId: empId.trim(),
          month: month.trim(),
          workingDays: parseInt(working),
          absentDays: parseInt(absent)
        });
      });
      resolve(records);
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
};
