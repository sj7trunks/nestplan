import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { authenticateToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  generateProjections,
  getYearlyDataWithTotals,
  updateYearData,
} from '../services/projectionService.js';

const router = Router();
const prisma = new PrismaClient();

const updateYearSchema = z.object({
  accountId: z.string(),
  startingAmount: z.number().min(0).optional(),
  contributionAmount: z.number().min(0).optional(),
  endAmount: z.number().min(0).optional(),
  isProjected: z.boolean().optional(),
});

const generateSchema = z.object({
  startYear: z.number().int().optional(),
  endAge: z.number().int().min(50).max(100).optional(),
});

// GET /api/years
router.get('/', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await getYearlyDataWithTotals(req.user!.userId);
    res.json(data);
  } catch (error) {
    next(error);
  }
});

// GET /api/years/:year
router.get('/:year', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const year = parseInt(req.params.year, 10);
    if (isNaN(year)) {
      throw new AppError('Invalid year', 400);
    }

    const yearData = await prisma.yearlyData.findMany({
      where: {
        userId: req.user!.userId,
        year,
      },
      include: { account: true },
    });

    if (yearData.length === 0) {
      throw new AppError('No data for this year', 404);
    }

    res.json(yearData);
  } catch (error) {
    next(error);
  }
});

// PUT /api/years/:year
router.put('/:year', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const year = parseInt(req.params.year, 10);
    if (isNaN(year)) {
      throw new AppError('Invalid year', 400);
    }

    const data = updateYearSchema.parse(req.body);

    // Get current year data and account info
    const existing = await prisma.yearlyData.findUnique({
      where: {
        userId_accountId_year: {
          userId: req.user!.userId,
          accountId: data.accountId,
          year,
        },
      },
      include: { account: true },
    });

    if (!existing) {
      throw new AppError('Year data not found', 404);
    }

    // Calculate updates
    const updates: {
      startingAmount?: number;
      contributionAmount?: number;
      endAmount?: number;
      isProjected?: boolean;
    } = {};

    // Determine the values to use for calculations
    const startingAmount = data.startingAmount ?? existing.startingAmount;
    const contributionAmount = data.contributionAmount ?? existing.contributionAmount;
    const interestRate = existing.account.expectedInterestRate;

    // If starting amount or contribution is being updated, recalculate end amount
    if (data.startingAmount !== undefined || data.contributionAmount !== undefined) {
      updates.startingAmount = startingAmount;
      updates.contributionAmount = contributionAmount;
      updates.endAmount = (startingAmount + contributionAmount) * (1 + interestRate);

      // Mark as non-projected (user has entered actual data)
      if (data.startingAmount !== undefined) {
        updates.isProjected = false;
      }
    }

    // If endAmount is explicitly provided, use it (for direct end amount edits)
    if (data.endAmount !== undefined) {
      updates.endAmount = data.endAmount;
      updates.isProjected = false;
    }

    // If isProjected is explicitly set, use it
    if (data.isProjected !== undefined) {
      updates.isProjected = data.isProjected;
    }

    const result = await updateYearData(req.user!.userId, year, data.accountId, updates);

    // Regenerate projections for future years starting from the next year
    await generateProjections({
      userId: req.user!.userId,
      startYear: year + 1,
    });

    res.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
    } else {
      next(error);
    }
  }
});

// POST /api/years/generate
router.post('/generate', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = generateSchema.parse(req.body);

    const projections = await generateProjections({
      userId: req.user!.userId,
      startYear: data.startYear,
      endAge: data.endAge,
    });

    res.json({
      message: 'Projections generated successfully',
      count: projections.length,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
    } else {
      next(error);
    }
  }
});

// POST /api/years/initial
// Set initial year data and generate projections
router.post('/initial', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      year: z.number().int(),
      accounts: z.array(z.object({
        accountId: z.string(),
        startingAmount: z.number().min(0),
        contributionAmount: z.number().min(0),
      })),
      endAge: z.number().int().min(50).max(100).optional(),
    });

    const data = schema.parse(req.body);

    // Create initial year data for each account
    for (const accountData of data.accounts) {
      // Get account to get interest rate
      const accountInfo = await prisma.account.findUnique({
        where: { id: accountData.accountId },
      });

      const interestRate = accountInfo?.expectedInterestRate ?? 0.07;
      // Calculate end amount: (starting + contribution) * (1 + rate)
      const endAmount = (accountData.startingAmount + accountData.contributionAmount) * (1 + interestRate);

      await prisma.yearlyData.upsert({
        where: {
          userId_accountId_year: {
            userId: req.user!.userId,
            accountId: accountData.accountId,
            year: data.year,
          },
        },
        create: {
          userId: req.user!.userId,
          accountId: accountData.accountId,
          year: data.year,
          startingAmount: accountData.startingAmount,
          contributionAmount: accountData.contributionAmount,
          endAmount,
          interestRate,
          isProjected: false,
        },
        update: {
          startingAmount: accountData.startingAmount,
          contributionAmount: accountData.contributionAmount,
          endAmount,
          interestRate,
          isProjected: false,
        },
      });

      // Update account contribution amount
      await prisma.account.update({
        where: { id: accountData.accountId },
        data: { contributionAmount: accountData.contributionAmount },
      });
    }

    // Generate projections
    const projections = await generateProjections({
      userId: req.user!.userId,
      startYear: data.year,
      endAge: data.endAge,
    });

    res.json({
      message: 'Initial data saved and projections generated',
      count: projections.length,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      next(new AppError(error.errors[0].message, 400));
    } else {
      next(error);
    }
  }
});

// DELETE /api/years
// Clear all projections (but keep historical data)
router.delete('/', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.yearlyData.deleteMany({
      where: {
        userId: req.user!.userId,
        isProjected: true,
      },
    });

    res.json({ message: 'Projections cleared' });
  } catch (error) {
    next(error);
  }
});

export default router;
