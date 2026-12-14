const express = require('express');
const prisma = require('../config/prisma');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

const router = express.Router();

// POST /api/leaves (Apply Leave)
router.post('/', authenticate, async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;
    const leave = await prisma.leaveRequest.create({
      data: {
        employeeId: req.user.employeeId,
        leaveType, // 'CASUAL' | 'SICK' | 'PAID'
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason,
      },
    });
    res.status(201).json(leave);
  } catch (err) {
    res.status(500).json({ message: 'Failed to apply leave', error: err.message });
  }
});

// GET /api/leaves
router.get('/', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'ADMIN') {
      const leaves = await prisma.leaveRequest.findMany({
        include: {
          employee: { select: { fullName: true, empCode: true, department: true } },
        },
        orderBy: { appliedAt: 'desc' },
      });
      return res.json(leaves);
    } else {
      const myLeaves = await prisma.leaveRequest.findMany({
        where: { employeeId: req.user.employeeId },
        orderBy: { appliedAt: 'desc' },
      });
      return res.json(myLeaves);
    }
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch leaves', error: err.message });
  }
});

// PATCH /api/leaves/:id/status (Approve / Reject)
router.patch('/:id/status', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body; // 'APPROVED' or 'REJECTED'

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid leave status' });
    }

    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: {
        status,
        reviewedById: req.user.userId,
      },
    });
    res.json(updated);
  } catch (err) {
    res.status(404).json({ message: 'Leave request not found', error: err.message });
  }
});

module.exports = router;