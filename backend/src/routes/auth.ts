import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { authenticateToken, generateToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { config } from '../config/index.js';
import { getCurrentYear } from '../utils/calculations.js';

const router = Router();
const prisma = new PrismaClient();

const registerSchema = z.object({
  username: z.string().min(3).max(50),
  password: z.string().min(6),
  age: z.number().int().min(18).max(100),
  targetRetirementAge: z.number().int().min(50).max(100).optional(),
});

const loginSchema = z.object({
  username: z.string(),
  password: z.string(),
});

const updateProfileSchema = z.object({
  currentAge: z.number().int().min(18).max(100).optional(),
  targetRetirementAge: z.number().int().min(50).max(100).nullable().optional(),
});

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!config.enableRegistration) {
      throw new AppError('Registration is disabled', 403);
    }

    const data = registerSchema.parse(req.body);

    // Check if username exists
    const existing = await prisma.user.findUnique({
      where: { username: data.username },
    });

    if (existing) {
      throw new AppError('Username already taken', 400);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const currentYear = getCurrentYear();
    const birthYear = currentYear - data.age;

    const user = await prisma.user.create({
      data: {
        username: data.username,
        passwordHash,
        currentAge: data.age,
        birthYear,
        targetRetirementAge: data.targetRetirementAge,
      },
    });

    const token = generateToken({ userId: user.id, username: user.username });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        currentAge: user.currentAge,
        birthYear: user.birthYear,
        targetRetirementAge: user.targetRetirementAge,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
    } else {
      next(error);
    }
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { username: data.username },
    });

    if (!user) {
      throw new AppError('Invalid username or password', 401);
    }

    const validPassword = await bcrypt.compare(data.password, user.passwordHash);
    if (!validPassword) {
      throw new AppError('Invalid username or password', 401);
    }

    const token = generateToken({ userId: user.id, username: user.username });

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        currentAge: user.currentAge,
        birthYear: user.birthYear,
        targetRetirementAge: user.targetRetirementAge,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
    } else {
      next(error);
    }
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.json({
      id: user.id,
      username: user.username,
      currentAge: user.currentAge,
      birthYear: user.birthYear,
      targetRetirementAge: user.targetRetirementAge,
      createdAt: user.createdAt,
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/auth/me
router.put('/me', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = updateProfileSchema.parse(req.body);

    const updateData: Record<string, any> = {};
    if (data.currentAge !== undefined) {
      updateData.currentAge = data.currentAge;
      updateData.birthYear = getCurrentYear() - data.currentAge;
    }
    if (data.targetRetirementAge !== undefined) {
      updateData.targetRetirementAge = data.targetRetirementAge;
    }

    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: updateData,
    });

    res.json({
      id: user.id,
      username: user.username,
      currentAge: user.currentAge,
      birthYear: user.birthYear,
      targetRetirementAge: user.targetRetirementAge,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
    } else {
      next(error);
    }
  }
});

export default router;
