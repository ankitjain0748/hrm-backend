const express = require('express');
const prisma = require('../config/prisma');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const getDateOnly = (dateStr) =>
  new Date(dateStr || new Date().toISOString().split('T')[0]);

// POST /api/attendance/mark
router.post('/mark', authenticate, async (req, res) => {
  try {
    const employeeId =
      req.user.role === 'ADMIN' && req.body.employeeId
        ? Number(req.body.employeeId)
        : req.user.employeeId;

    const status = req.body.status || 'PRESENT';
    const date = getDateOnly(req.body.date);

    const record = await prisma.attendance.upsert({
      where: {
        employeeId_date: { employeeId, date },
      },
      update: { status },
      create: {
        employeeId,
        date,
        status,
        checkInTime: new Date(),
      },
    });

    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ message: 'Failed to mark attendance', error: err.message });
  }
});

// GET /api/attendance?date=YYYY-MM-DD
router.get('/', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'ADMIN') {
      const targetDate = getDateOnly(req.query.date);

      const employees = await prisma.employee.findMany({
        orderBy: { fullName: 'asc' },
        include: {
          attendances: {
            where: { date: targetDate },
            take: 1,
          },
        },
      });

      // Clean response taaki Present aur Absent dono ek saath dikhein
      const formatted = employees.map((emp) => ({
        employeeId: emp.id,
        empCode: emp.empCode,
        fullName: emp.fullName,
        department: emp.department,
        status: emp.attendances[0]?.status || 'ABSENT',
        checkInTime: emp.attendances[0]?.checkInTime || null,
        date: targetDate,
      }));

      return res.json(formatted);
    } else {
      const history = await prisma.attendance.findMany({
        where: { employeeId: req.user.employeeId },
        orderBy: { date: 'desc' },
        take: 30,
      });
      return res.json(history);
    }
  } catch (err) {
    res.status(500).json({ message: 'Failed to load attendance', error: err.message });
  }
});

module.exports = router;