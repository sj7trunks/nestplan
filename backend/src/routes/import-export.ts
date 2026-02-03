import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { authenticateToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { exportToExcel, importFromExcel } from '../services/excelService.js';
import { generateProjections } from '../services/projectionService.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// POST /api/import/excel
router.post(
  '/excel',
  authenticateToken,
  upload.single('file'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw new AppError('No file uploaded', 400);
      }

      const result = await importFromExcel(req.user!.userId, req.file.buffer);

      // Regenerate projections after import to recalculate future years
      if (result.yearsImported > 0) {
        await generateProjections({ userId: req.user!.userId });
      }

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/export/excel
router.get('/excel', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const buffer = await exportToExcel({ userId: req.user!.userId });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="nestplan-projections-${new Date().toISOString().split('T')[0]}.xlsx"`
    );
    res.send(buffer);
  } catch (error) {
    next(error);
  }
});

export default router;
