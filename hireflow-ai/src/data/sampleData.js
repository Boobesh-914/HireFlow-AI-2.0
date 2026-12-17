import { addDays } from '../utils/format.js';

export const DEPARTMENTS = ['Engineering', 'Design', 'Marketing', 'Sales', 'Human Resources', 'Finance'];
export const STATUSES = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Offered', 'Hired', 'Rejected'];
export const LEAVE_TYPES = ['Casual', 'Sick', 'Earned', 'Unpaid'];

const employee = (n, name, department, designation, location, joined) => ({
  id: `EMP-${String(n).padStart(3, '0')}`,
  name,
  department,
  designation,
  location,
  joined,
  email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@hireflow.example`,
  phone: `+91 90000 ${String(10000 + n * 137).slice(-5)}`,
});

const job = (id, title, department, location, minExperience, openings, skills, description) => ({
  id, title, department, location, minExperience, openings, skills, description,
  type: 'Full-time', status: 'Open', posted: addDays(-20),
});

const candidate = (n, name, jobId, status, experience, daysAgo) => ({
  id: `APP-${100 + n}`,
  name,
  jobId,
  status,
  experience,
  applied: addDays(-daysAgo),
  email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
  phone: `+91 98000 ${20000 + n}`,
  coverNote: '',
  resumeName: '',
  ai: { state: 'none' }, // AI results only ever come from the webhook.
});

// Built on each call so that dates stay relative to the day the app is first opened.
export function createSampleData() {
  const employees = [
    employee(1, 'Ananya Raman', 'Engineering', 'Engineering Manager', 'Coimbatore', '2021-03-15'),
    employee(2, 'Karthik Subramanian', 'Engineering', 'Senior Full Stack Developer', 'Coimbatore', '2022-01-10'),
    employee(3, 'Meera Nair', 'Design', 'Product Designer', 'Bengaluru', '2022-08-01'),
    employee(4, 'Arjun Prakash', 'Sales', 'Account Executive', 'Chennai', '2023-02-20'),
    employee(5, 'Divya Lakshmi', 'Human Resources', 'HR Business Partner', 'Coimbatore', '2021-11-08'),
    employee(6, 'Mohammed Irfan', 'Engineering', 'QA Engineer', 'Coimbatore', '2023-07-17'),
    employee(7, 'Sneha Iyer', 'Marketing', 'Content Strategist', 'Bengaluru', '2024-04-01'),
    employee(8, 'Vignesh Kumar', 'Finance', 'Financial Analyst', 'Chennai', '2024-09-23'),
    employee(9, 'Priya Menon', 'Engineering', 'DevOps Engineer', 'Coimbatore', '2025-01-06'),
    employee(10, 'Rahul Dev', 'Sales', 'Sales Development Rep', 'Chennai', '2025-06-16'),
  ];

  const jobs = [
    job('JOB-1', 'Full Stack Developer', 'Engineering', 'Coimbatore', 1, 2, ['React', 'Node.js', 'JavaScript', 'REST APIs', 'SQL'], 'Build and maintain web features across the frontend and backend.'),
    job('JOB-2', 'UI/UX Designer', 'Design', 'Bengaluru', 2, 1, ['Figma', 'Prototyping', 'User Research', 'Design Systems'], 'Design intuitive product experiences from research to handoff.'),
    job('JOB-3', 'Digital Marketing Executive', 'Marketing', 'Remote', 1, 1, ['SEO', 'Google Analytics', 'Content Writing', 'Social Media'], 'Plan and run campaigns that bring in qualified leads.'),
  ];

  const candidates = [
    candidate(1, 'Aarav Sharma', 'JOB-1', 'Interview', 2, 12),
    candidate(2, 'Nithya Sri', 'JOB-1', 'Shortlisted', 1, 9),
    candidate(3, 'Harish Balaji', 'JOB-1', 'Applied', 0, 2),
    candidate(4, 'Fathima Zahra', 'JOB-2', 'Interview', 3, 11),
    candidate(5, 'Rohan Das', 'JOB-2', 'Screening', 2, 6),
    candidate(6, 'Keerthana V', 'JOB-3', 'Offered', 2, 18),
    candidate(7, 'Sanjay Krishnan', 'JOB-3', 'Rejected', 0, 15),
    candidate(8, 'Lavanya Mohan', 'JOB-1', 'Applied', 3, 1),
  ];

  const interview = (id, candidateId, date, time, interviewer, mode, status, feedback = null) =>
    ({ id, candidateId, date, time, interviewer, mode, status, feedback, link: '' });

  const interviews = [
    interview('INT-1', 'APP-101', addDays(1), '10:30', 'Karthik Subramanian', 'Video call', 'Scheduled'),
    interview('INT-2', 'APP-104', addDays(3), '14:00', 'Meera Nair', 'In person', 'Scheduled'),
    interview('INT-3', 'APP-106', addDays(-5), '11:00', 'Sneha Iyer', 'Video call', 'Completed', {
      rating: 4, recommendation: 'Hire', notes: 'Clear communicator with solid campaign examples.',
    }),
  ];

  // Two weeks of weekday attendance with a predictable mix of lates and absences.
  const attendance = [];
  for (let back = 14; back >= 1; back -= 1) {
    const date = addDays(-back);
    const weekday = new Date(`${date}T00:00:00`).getDay();
    if (weekday === 0 || weekday === 6) continue;
    employees.forEach((e, i) => {
      const seed = (back * 7 + i * 3) % 19;
      if (seed === 0) return; // absent
      const checkIn = seed <= 2 ? '09:52' : `09:${String(5 + (seed % 20)).padStart(2, '0')}`;
      attendance.push({ employeeId: e.id, date, checkIn, checkOut: `18:${String(seed * 2).padStart(2, '0')}` });
    });
  }
  employees.slice(0, 6).forEach((e, i) =>
    attendance.push({ employeeId: e.id, date: addDays(0), checkIn: i === 3 ? '09:48' : `09:0${i + 2}`, checkOut: '' }),
  );

  const leave = (id, employeeId, type, from, to, reason, status) =>
    ({ id, employeeId, type, from, to, reason, status, applied: addDays(-4) });

  const leaves = [
    leave('LV-1', 'EMP-007', 'Casual', addDays(2), addDays(3), 'Family function', 'Pending'),
    leave('LV-2', 'EMP-009', 'Sick', addDays(0), addDays(0), 'Fever', 'Approved'),
    leave('LV-3', 'EMP-004', 'Earned', addDays(10), addDays(14), 'Vacation', 'Pending'),
    leave('LV-4', 'EMP-002', 'Casual', addDays(-20), addDays(-19), 'Personal work', 'Approved'),
    leave('LV-5', 'EMP-008', 'Unpaid', addDays(-9), addDays(-8), 'Travel', 'Rejected'),
  ];

  const activity = (id, text, minutesAgo) => ({ id, text, at: Date.now() - minutesAgo * 60000 });
  const activities = [
    activity('A1', 'Lavanya Mohan applied for Full Stack Developer', 95),
    activity('A2', 'Sneha Iyer requested casual leave', 260),
    activity('A3', 'Interview scheduled with Aarav Sharma', 1500),
    activity('A4', 'Offer extended to Keerthana V', 2900),
  ];

  return { employees, jobs, candidates, interviews, attendance, leaves, activities };
}
