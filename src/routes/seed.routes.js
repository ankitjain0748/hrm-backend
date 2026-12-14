const express = require('express');
const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

const router = express.Router();

// POST /api/seed/bulk
router.post('/bulk', async (req, res) => {
  try {
    const { admins = [], employees = [], attendances = [], leaveRequests = [] } = req.body;

    // 1. Saare passwords pehle hi parallel hash kar lo (Fast!)
    const [adminHashes, empHashes] = await Promise.all([
      Promise.all(admins.map((a) => bcrypt.hash(a.password || 'Admin@123', 10))),
      Promise.all(employees.map((e) => bcrypt.hash(e.password || 'Emp@123', 10))),
    ]);

    const adminMap = {};
    const empMap = {};

    // 2. Upsert Admins
    for (let i = 0; i < admins.length; i++) {
      const admin = admins[i];
      const user = await prisma.user.upsert({
        where: { email: admin.email },
        update: {},
        create: {
          email: admin.email,
          passwordHash: adminHashes[i],
          role: 'ADMIN',
        },
      });
      adminMap[admin.email] = user.id;
    }

    // 3. Upsert Employees (User + Employee)
    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i];
      const user = await prisma.user.upsert({
        where: { email: emp.email },
        update: {},
        create: {
          email: emp.email,
          passwordHash: empHashes[i],
          role: 'EMPLOYEE',
        },
      });

      const employee = await prisma.employee.upsert({
        where: { empCode: emp.empCode },
        update: {
          fullName: emp.fullName,
          phone: emp.phone || null,
          department: emp.department,
          designation: emp.designation,
          salary: Number(emp.salary || 0),
        },
        create: {
          userId: user.id,
          empCode: emp.empCode,
          fullName: emp.fullName,
          phone: emp.phone || null,
          department: emp.department,
          designation: emp.designation,
          joiningDate: emp.joiningDate ? new Date(emp.joiningDate) : new Date(),
          salary: Number(emp.salary || 0),
        },
      });
      empMap[emp.empCode] = employee.id;
    }

    // 4. Upsert Attendances in parallel
    const validAttendances = attendances.filter((att) => empMap[att.empCode]);
    await Promise.all(
      validAttendances.map((att) => {
        const employeeId = empMap[att.empCode];
        const dateObj = new Date(att.date); // "YYYY-MM-DD"
        return prisma.attendance.upsert({
          where: {
            employeeId_date: { employeeId, date: dateObj },
          },
          update: {
            status: att.status,
            notes: att.notes || null,
          },
          create: {
            employeeId,
            date: dateObj,
            status: att.status,
            notes: att.notes || null,
            checkInTime: new Date(),
          },
        });
      })
    );

    // 5. Create Leave Requests (skip if already exists)
    let leaveCount = 0;
    for (const leave of leaveRequests) {
      const employeeId = empMap[leave.empCode];
      if (!employeeId) continue;

      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);

      const existing = await prisma.leaveRequest.findFirst({
        where: {
          employeeId,
          leaveType: leave.leaveType,
          startDate,
          endDate,
        },
      });

      if (!existing) {
        await prisma.leaveRequest.create({
          data: {
            employeeId,
            leaveType: leave.leaveType,
            startDate,
            endDate,
            reason: leave.reason,
            status: leave.status || 'PENDING',
            reviewedById: leave.reviewedByEmail ? adminMap[leave.reviewedByEmail] || null : null,
          },
        });
        leaveCount++;
      }
    }

    res.status(201).json({
      message: 'All tables populated successfully!',
      summary: {
        adminsProcessed: Object.keys(adminMap).length,
        employeesProcessed: Object.keys(empMap).length,
        attendancesProcessed: validAttendances.length,
        leavesCreated: leaveCount,
      },
    });
  } catch (err) {
    res.status(400).json({ message: 'Bulk seed failed', error: err.message });
  }
});



module.exports = router;