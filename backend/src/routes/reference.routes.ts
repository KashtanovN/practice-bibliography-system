import { Router } from 'express';
import { pool } from '../db';
import { requireAuth } from '../middleware/auth';
import { AuthRequest } from '../types';
import { writeSystemLog } from '../services/system-log.service';

const router = Router();

router.use(requireAuth);

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const q = String(req.query['q'] || '').trim();
    const type = String(req.query['type'] || '').trim();
    const params: unknown[] = [userId];
    const where = ['user_id = $1'];

    if (q) {
      params.push(`%${q}%`);
      where.push(`(title ILIKE $${params.length} OR authors ILIKE $${params.length} OR formatted_text ILIKE $${params.length})`);
    }

    if (type) {
      params.push(type);
      where.push(`source_type = $${params.length}`);
    }

    const result = await pool.query(
      `SELECT id, source_type, standard, title, authors, publication_year, formatted_text, fields, created_at, updated_at
       FROM bibliographic_references
       WHERE ${where.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    );

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const { sourceType, standard, title, authors, publicationYear, formattedText, fields } = req.body;

    if (!sourceType || !title || !formattedText) {
      res.status(400).json({ message: 'Укажите тип источника, название и сформированную ссылку' });
      return;
    }

    const result = await pool.query(
      `INSERT INTO bibliographic_references (user_id, source_type, standard, title, authors, publication_year, formatted_text, fields)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, source_type, standard, title, authors, publication_year, formatted_text, fields, created_at, updated_at`,
      [
        userId,
        sourceType,
        standard || 'GOST_7_0_5_2008',
        title,
        authors || null,
        publicationYear || null,
        formattedText,
        fields || {}
      ]
    );

    await writeSystemLog({
      userId,
      action: 'reference_created',
      message: `Создана библиографическая запись "${title}"`,
      details: {
        referenceId: result.rows[0].id,
        sourceType,
        standard: standard || 'GOST_7_0_5_2008'
      },
      ipAddress: req.ip
    });

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const id = Number(req.params['id']);
    const { sourceType, standard, title, authors, publicationYear, formattedText, fields } = req.body;

    if (!sourceType || !title || !formattedText) {
      res.status(400).json({ message: 'Укажите тип источника, название и сформированную ссылку' });
      return;
    }

    const result = await pool.query(
      `UPDATE bibliographic_references
       SET source_type = $1,
           standard = $2,
           title = $3,
           authors = $4,
           publication_year = $5,
           formatted_text = $6,
           fields = $7,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8 AND user_id = $9
       RETURNING id, source_type, standard, title, authors, publication_year, formatted_text, fields, created_at, updated_at`,
      [
        sourceType,
        standard || 'GOST_7_0_5_2008',
        title,
        authors || null,
        publicationYear || null,
        formattedText,
        fields || {},
        id,
        userId
      ]
    );

    if (!result.rows[0]) {
      res.status(404).json({ message: 'Ссылка не найдена' });
      return;
    }

    await writeSystemLog({
      userId,
      action: 'reference_updated',
      message: `Обновлена библиографическая запись "${title}"`,
      details: {
        referenceId: result.rows[0].id,
        sourceType,
        standard: standard || 'GOST_7_0_5_2008'
      },
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const result = await pool.query('DELETE FROM bibliographic_references WHERE id = $1 AND user_id = $2 RETURNING id', [
      Number(req.params['id']),
      req.user!.id
    ]);

    if (!result.rows[0]) {
      res.status(404).json({ message: 'Ссылка не найдена' });
      return;
    }

    await writeSystemLog({
      userId: req.user!.id,
      action: 'reference_deleted',
      message: `Удалена библиографическая запись #${result.rows[0].id}`,
      details: {
        referenceId: result.rows[0].id
      },
      ipAddress: req.ip
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
