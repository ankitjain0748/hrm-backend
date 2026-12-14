const express = require('express');
const prisma = require('../config/prisma');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Helper: Postgres @db.Date se exact match ke liye YYYY-MM-DDT00:00:00.000Z
const getTodayDate = () => new Date(new Date().toISOString().split('T')[0]);

router.get('/stats', authenticate, async (req, res) => {
  try {
    const today = getTodayDate();

    if (req.user.role === 'ADMIN') {
      const [totalEmployees, presentToday, pendingLeaves] = await Promise.all([
        prisma.employee.count(),
        prisma.attendance.count({ where: { date: today, status: 'PRESENT' } }),
        prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
      ]);

      return res.json({
        totalEmployees,
        presentToday,
        absentToday: Math.max(0, totalEmployees - presentToday),
        pendingLeaves,
      });
    } else {
      const [todayRecord, pendingLeaves, totalPresentDays] = await Promise.all([
        prisma.attendance.findUnique({
          where: { employeeId_date: { employeeId: req.user.employeeId, date: today } },
        }),
        prisma.leaveRequest.count({
          where: { employeeId: req.user.employeeId, status: 'PENDING' },
        }),
        prisma.attendance.count({
          where: { employeeId: req.user.employeeId, status: 'PRESENT' },
        }),
      ]);

      return res.json({
        todayStatus: todayRecord?.status || 'NOT_MARKED',
        pendingLeaves,
        totalPresentDays,
      });
    }
  } catch (err) {
    res.status(500).json({ message: 'Failed to load stats', error: err.message });
  }
});

module.exports = router;