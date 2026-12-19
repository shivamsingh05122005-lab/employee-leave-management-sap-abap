'use strict';
// Store ISO date strings. Calendar math uses UTC midnights.
const DAY = 86400000;
const iso = (date) => date.toISOString().slice(0, 10);
function today() {
  const now = new Date();
  return iso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}
const addDays = (date, n) => iso(new Date(Date.parse(date) + n * DAY));
function monthStart(date, offset = 0) {
  const d = new Date(date);
  return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1)));
}
function seedData(now = today()) {
  const departments = ['IT', 'Finance', 'Human Resources', 'Marketing', 'Operations'];
  const managers = ['Kavita Rao', 'Anil Verma', 'Leena Roy', 'Arjun Das', 'Naina Batra'].map(
    (name, i) => ({
      id: 'M0000' + (i + 1),
      name,
      department: departments[i],
      email: `manager${i + 1}@example.com`,
    }),
  );
  const names = [
    'Shivam Singh',
    'Ananya Sharma',
    'Rohan Mehta',
    'Priya Nair',
    'Aarav Patel',
    'Isha Gupta',
    'Vikram Joshi',
    'Sneha Reddy',
    'Kabir Malhotra',
    'Diya Shah',
    'Rahul Kapoor',
    'Meera Iyer',
    'Aditya Kumar',
    'Neha Mishra',
    'Varun Bose',
    'Maya Sinha',
    'Kunal Saxena',
    'Aisha Khan',
    'Arnav Jain',
    'Tara Menon',
    'Riya Desai',
    'Aman Yadav',
    'Pooja Sen',
    'Dev Khanna',
    'Sara Thomas',
  ];
  const jobs = [
    'Software Developer',
    'Financial Analyst',
    'HR Specialist',
    'Brand Associate',
    'Operations Analyst',
  ];
  const employees = names.map((name, i) => ({
    id: 'E00' + (101 + i),
    name,
    department: departments[i % 5],
    designation: jobs[i % 5],
    email: name.toLowerCase().replace(' ', '.') + '@example.com',
    joined: addDays(now, -540 - i * 37),
    manager: managers[i % 5].id,
  }));
  const types = [
    {
      id: 'CASL',
      name: 'Casual Leave',
      max: 7,
      description: 'Short personal commitments and family occasions.',
    },
    {
      id: 'SICK',
      name: 'Sick Leave',
      max: 10,
      description: 'Medical appointments, illness and recovery.',
    },
    {
      id: 'EARN',
      name: 'Earned Leave',
      max: 30,
      description: 'Planned holidays and extended time off.',
    },
    { id: 'LWOP', name: 'Leave Without Pay', max: 60, description: 'Unpaid time off by arrangement.' },
  ];
  const reasons = [
    ['Family event', 'Personal appointment', 'Family commitments'],
    ['Medical appointment', 'Rest and recovery', 'Health check-up'],
    ['Planned holiday', 'Family trip', 'Annual break'],
    ['Personal travel', 'Extended family visit', 'Study break'],
  ];
  const requests = [];
  // Each employee appears at most once per month. Historic visits end before month-end.
  const cohorts = [8, 15, 11, 19, 14, 22];
  const order = [0, 3, 2, 1, 4, 6, 9, 12, 18, 7, 20, 22, 10, 24, 11, 15, 14, 13, 5, 16, 8, 19];
  cohorts.forEach((count, m) => {
    const first = monthStart(now, m - 5),
      current = m === 5;
    for (let j = 0; j < count; j++) {
      const i = count - 1 - j;
      const person = employees[current ? order[i] : (i + 7 * m) % 25];
      const k = [0, 1, 2, 0, 1, 3, 2, 0, 1, 0, 2, 3, 0, 1, 2, 0, 1, 0, 2, 1][(i + m * 4) % 20];
      const offset = current ? Math.min(i, Math.round((Date.parse(now) - Date.parse(first)) / DAY)) : 0;
      const created = current
        ? addDays(now, -Math.floor(offset / 2))
        : addDays(first, Math.floor((21 * j) / count));
      const active = current && [5, 10, 17].includes(i);
      const start = current ? (active ? now : addDays(now, 1 + i)) : addDays(created, 1);
      const days = 1 + ((i * 3 + m) % 4);
      const status = current
        ? [
            'P',
            'A',
            'P',
            'R',
            'A',
            'A',
            'P',
            'P',
            'A',
            'P',
            'A',
            'R',
            'P',
            'P',
            'A',
            'P',
            'A',
            'A',
            'P',
            'A',
            'P',
            'P',
          ][i]
        : i % 6 === 3
          ? 'R'
          : 'A';
      requests.push({
        id: 'LR' + String(1001 + requests.length).padStart(8, '0'),
        emp: person.id,
        type: types[k].id,
        start,
        end: addDays(start, days - 1),
        days,
        manager: person.manager,
        reason: reasons[k][i % 3],
        created,
        updated: created,
        status,
        remarks:
          status === 'A'
            ? 'Coverage confirmed.'
            : status === 'R'
              ? 'Please select different dates due to a scheduling conflict.'
              : '',
      });
    }
  });
  return { employees, managers, types, requests, sequence: 1000 + requests.length, departments };
}
const STORAGE_KEY = 'leaveflow.sap.demo.v1';
const statusText = { P: 'Pending', A: 'Approved', R: 'Rejected' };
function readData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const data = seedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return data;
  }
  const data = JSON.parse(raw);
  if (
    !data ||
    !['employees', 'managers', 'types', 'requests', 'departments'].every((k) =>
      Array.isArray(data[k]),
    ) ||
    !Number.isInteger(data.sequence)
  )
    throw Error('Invalid demo storage');
  return data;
}
