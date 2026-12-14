const express = require('express');
const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

const router = express.Router();

// GET all employees
router.get('/', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const employees = await prisma.employee.findMany({
      include: { user: { select: { email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(employees);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch employees', error: err.message });
  }
});

// POST create employee (Nested write = automatic transaction!)
router.post('/', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { email, password, empCode, fullName, phone, department, designation, joiningDate, salary } = req.body;
    const passwordHash = await bcrypt.hash(password || 'Welcome@123', 10);

    const newEmployee = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: 'EMPLOYEE',
        },
      });

      return tx.employee.create({
        data: {
          userId: user.id,
          empCode,
          fullName,
          phone,
          department,
          designation,
          joiningDate: joiningDate ? new Date(joiningDate) : new Date(),
          salary: salary ? Number(salary) : 0,
        },
        include: { user: { select: { email: true } } },
      });
    });

    res.status(201).json(newEmployee);
  } catch (err) {
    res.status(400).json({ message: 'Error creating employee', error: err.message });
  }
});

// PUT update employee
router.put('/:id', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { fullName, phone, department, designation, salary } = req.body;

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        fullName,
        phone,
        department,
        designation,
        salary: salary !== undefined ? Number(salary) : undefined,
      },
    });
    res.json(updated);
  } catch (err) {
    res.status(404).json({ message: 'Employee not found or update failed', error: err.message });
  }
});

// DELETE employee (Deleting user cascades to employee + attendance + leaves)
router.delete('/:id', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const employee = await prisma.employee.findUnique({ where: { id } });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    await prisma.user.delete({ where: { id: employee.userId } });
    res.json({ message: 'Employee deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete employee', error: err.message });
  }
});

module.exports = router;