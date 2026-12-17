const express = require('express');
const mongoose = require('mongoose');
const { body, param, validationResult } = require('express-validator');
const Student = require('../models/Student');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

const marksValidators = [
  body('marks').optional().isArray().withMessage('marks must be an array'),
  body('marks.*.subject')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Each mark entry must include a subject'),
  body('marks.*.score')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Each mark score must be between 0 and 100')
];

function checkValidation(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array()
    });
    return true;
  }
  return false;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/students?page=1&limit=10&search=name&sort=marks
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const sortParam = typeof req.query.sort === 'string' ? req.query.sort.trim() : '-enrolledAt';

    const filter = {};
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: pattern }, { rollNumber: pattern }, { email: pattern }];
    }

    const total = await Student.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const skip = (page - 1) * limit;

    let students;
    if (sortParam === 'marks' || sortParam === '-marks') {
      const sortDirection = sortParam === '-marks' ? -1 : 1;
      students = await Student.aggregate([
        { $match: filter },
        {
          $addFields: {
            averageMarks: {
              $cond: [
                { $gt: [{ $size: { $ifNull: ['$marks', []] } }, 0] },
                { $avg: '$marks.score' },
                0
              ]
            }
          }
        },
        { $sort: { averageMarks: sortDirection, name: 1 } },
        { $skip: skip },
        { $limit: limit }
      ]);
    } else {
      const allowedSorts = {
        name: { name: 1 },
        '-name': { name: -1 },
        rollNumber: { rollNumber: 1 },
        '-rollNumber': { rollNumber: -1 },
        enrolledAt: { enrolledAt: 1 },
        '-enrolledAt': { enrolledAt: -1 }
      };
      const sortObj = allowedSorts[sortParam] || { enrolledAt: -1 };
      students = await Student.find(filter).sort(sortObj).skip(skip).limit(limit).lean();
    }

    return res.status(200).json({
      success: true,
      data: students,
      total,
      page,
      limit,
      totalPages
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/students/:id
router.get(
  '/:id',
  [param('id').custom((v) => mongoose.isValidObjectId(v)).withMessage('Invalid student ID')],
  async (req, res, next) => {
    try {
      if (checkValidation(req, res)) return;

      const student = await Student.findById(req.params.id).lean();
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      return res.status(200).json({
        success: true,
        data: student
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/students
router.post(
  '/',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Name is required (min 2 characters)'),
    body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
    ...marksValidators
  ],
  async (req, res, next) => {
    try {
      if (checkValidation(req, res)) return;

      const { name, rollNumber, email, marks, enrolledAt, isActive } = req.body;
      const student = await Student.create({
        name,
        rollNumber,
        email,
        marks: marks || [],
        enrolledAt: enrolledAt || Date.now(),
        isActive: isActive !== undefined ? isActive : true
      });

      return res.status(201).json({
        success: true,
        id: student._id.toString(),
        data: student
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/students/:id (Protected: full replacement)
router.put(
  '/:id',
  authMiddleware,
  [
    param('id').custom((v) => mongoose.isValidObjectId(v)).withMessage('Invalid student ID'),
    body('name').trim().isLength({ min: 2 }).withMessage('Name is required (min 2 characters)'),
    body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
    ...marksValidators
  ],
  async (req, res, next) => {
    try {
      if (checkValidation(req, res)) return;

      const { name, rollNumber, email, marks = [], enrolledAt, isActive = true } = req.body;
      const updated = await Student.findByIdAndUpdate(
        req.params.id,
        {
          name,
          rollNumber,
          email,
          marks,
          ...(enrolledAt ? { enrolledAt } : {}),
          isActive
        },
        { new: true, runValidators: true }
      );

      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      return res.status(200).json({
        success: true,
        data: updated
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/students/:id (Protected: partial update)
router.patch(
  '/:id',
  authMiddleware,
  [
    param('id').custom((v) => mongoose.isValidObjectId(v)).withMessage('Invalid student ID'),
    body('name').optional().trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('rollNumber').optional().trim().notEmpty().withMessage('Roll number cannot be empty'),
    body('email').optional().trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
    ...marksValidators
  ],
  async (req, res, next) => {
    try {
      if (checkValidation(req, res)) return;

      const allowedFields = ['name', 'rollNumber', 'email', 'marks', 'enrolledAt', 'isActive'];
      const updates = {};
      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          updates[field] = req.body[field];
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No valid update fields provided'
        });
      }

      const patched = await Student.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true
      });

      if (!patched) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      return res.status(200).json({
        success: true,
        data: patched
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/students/:id (Protected)
router.delete(
  '/:id',
  authMiddleware,
  [param('id').custom((v) => mongoose.isValidObjectId(v)).withMessage('Invalid student ID')],
  async (req, res, next) => {
    try {
      if (checkValidation(req, res)) return;

      const deleted = await Student.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      return res.status(204).send();
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
