import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { authenticateToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();
const prisma = new PrismaClient();

const createAccountSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['401K', 'IRA', 'ROTH_IRA', 'BROKERAGE', 'CUSTOM']),
  expectedInterestRate: z.number().min(0).max(1).default(0.07),
  contributionAmount: z.number().min(0).default(0),
  contributionIncreaseType: z.enum(['FIXED', 'PERCENTAGE']).default('FIXED'),
  contributionIncreaseValue: z.number().min(0).default(0),
  contributionLimit: z.number().min(0).nullable().optional(),
  displayOrder: z.number().int().min(0).optional(),
});

const updateAccountSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  expectedInterestRate: z.number().min(0).max(1).optional(),
  contributionAmount: z.number().min(0).optional(),
  contributionIncreaseType: z.enum(['FIXED', 'PERCENTAGE']).optional(),
  contributionIncreaseValue: z.number().min(0).optional(),
  contributionLimit: z.number().min(0).nullable().optional(),
  isActive: z.boolean().optional(),
  displayOrder: z.number().int().min(0).optional(),
});

// GET /api/accounts
router.get('/', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';

    const accounts = await prisma.account.findMany({
      where: {
        userId: req.user!.userId,
        ...(includeInactive ? {} : { isActive: true }),
      },
      orderBy: { displayOrder: 'asc' },
    });

    res.json(accounts);
  } catch (error) {
    next(error);
  }
});

// POST /api/accounts
router.post('/', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = createAccountSchema.parse(req.body);

    // Get next display order if not provided
    let displayOrder = data.displayOrder;
    if (displayOrder === undefined) {
      const lastAccount = await prisma.account.findFirst({
        where: { userId: req.user!.userId },
        orderBy: { displayOrder: 'desc' },
      });
      displayOrder = (lastAccount?.displayOrder ?? -1) + 1;
    }

    const account = await prisma.account.create({
      data: {
        userId: req.user!.userId,
        name: data.name,
        type: data.type,
        expectedInterestRate: data.expectedInterestRate,
        contributionAmount: data.contributionAmount,
        contributionIncreaseType: data.contributionIncreaseType,
        contributionIncreaseValue: data.contributionIncreaseValue,
        contributionLimit: data.contributionLimit,
        displayOrder,
      },
    });

    res.status(201).json(account);
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
    } else {
      next(error);
    }
  }
});

// GET /api/accounts/:id
router.get('/:id', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const account = await prisma.account.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.userId,
      },
    });

    if (!account) {
      throw new AppError('Account not found', 404);
    }

    res.json(account);
  } catch (error) {
    next(error);
  }
});

// PUT /api/accounts/:id
router.put('/:id', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = updateAccountSchema.parse(req.body);

    const account = await prisma.account.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.userId,
      },
    });

    if (!account) {
      throw new AppError('Account not found', 404);
    }

    const updated = await prisma.account.update({
      where: { id: req.params.id },
      data,
    });

    res.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
    } else {
      next(error);
    }
  }
});

// DELETE /api/accounts/:id (soft delete)
router.delete('/:id', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const account = await prisma.account.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.userId,
      },
    });

    if (!account) {
      throw new AppError('Account not found', 404);
    }

    await prisma.account.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// POST /api/accounts/reorder
router.post('/reorder', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      accountIds: z.array(z.string()),
    });
    const { accountIds } = schema.parse(req.body);

    // Update display order for each account
    await Promise.all(
      accountIds.map((id, index) =>
        prisma.account.updateMany({
          where: { id, userId: req.user!.userId },
          data: { displayOrder: index },
        })
      )
    );

    const accounts = await prisma.account.findMany({
      where: { userId: req.user!.userId, isActive: true },
      orderBy: { displayOrder: 'asc' },
    });

    res.json(accounts);
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
    } else {
      next(error);
    }
  }
});

export default router;
