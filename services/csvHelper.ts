
import { AttendanceRecord, User } from "../types";

export const exportAttendanceCSV = (attendance: AttendanceRecord[], users: User[], month: string) => {
  const headers = ['Employee ID', 'Name', 'Month', 'Working Days', 'Sick', 'Permission', 'Alpha', 'Overtime (Hours)'];
  const rows = users.map(u => {
    const record = attendance.find(a => a.employeeId === u.id && a.month === month);
    return [
      u.id,
      u.name,
      month,
      record?.workingDays || 22,
      record?.sickDays || 0,
      record?.permissionDays || 0,
      record?.alphaDays || 0,
      record?.overtimeHours || 0
    ];
  });

  const csvContent = [
    headers.join(','),
    ...rows.map(r => r.join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `attendance_report_${month}.csv`;
  link.click();
};

export const generateAttendanceTemplate = () => {
  const headers = ['EmployeeID', 'Month(YYYY-MM)', 'WorkingDays', 'SickDays', 'PermissionDays', 'AlphaDays', 'OvertimeHours'];
  const example = ['u-123', '2024-01', '22', '0', '0', '0', '0'];
  
  const csvContent = [headers.join(','), example.join(',')].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `attendance_import_template.csv`;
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
        const cols = line.split(',');
        
        // Basic Validation: Ensure we have enough columns
        if (cols.length >= 3) {
            records.push({
              employeeId: cols[0].trim(),
              month: cols[1].trim(),
              workingDays: parseInt(cols[2]) || 22,
              sickDays: parseInt(cols[3]) || 0,
              permissionDays: parseInt(cols[4]) || 0,
              alphaDays: parseInt(cols[5]) || 0,
              overtimeHours: parseFloat(cols[6]) || 0
            });
        }
      });
      resolve(records);
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
};
