import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { Router } from 'express';
import {
  countAdmins,
  createAdmin,
  createCategory,
  createPriceListItem,
  createProduct,
  deleteCategory,
  deletePriceListItem,
  deleteProduct,
  findAdminByEmail,
  getDashboardStats,
  getEnquiryById,
  getProductById,
  getSettings,
  isEnvAdminConfigured,
  listCategories,
  listEnquiries,
  listPriceList,
  listProducts,
  touchAdminLogin,
  updateCategory,
  updateEnquiryNotes,
  updateEnquiryStatus,
  updatePriceListItem,
  updateProduct,
  updateSettings,
} from '../services/repository.ts';
import {
  authRateLimiter,
  requireAdminAuth,
  signAdminToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  adminLoginSchema,
  adminSetupSchema,
  businessSettingsUpdateSchema,
  categoryInputSchema,
  enquiryNotesSchema,
  enquiryStatusSchema,
  priceListInputSchema,
  productInputSchema,
} from '../validators/schemas.ts';

const router = Router();

const UPLOAD_DIR = process.env.VERCEL
  ? path.join('/tmp', 'uploads')
  : path.resolve(process.cwd(), 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TO_EXT[file.mimetype];
    if (!ext) {
      cb(new Error('Only JPG, PNG, and WebP images are allowed'), '');
      return;
    }
    const safeName = `img-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TO_EXT[file.mimetype]) {
      cb(new Error('Only JPG, PNG, and WebP images are allowed'));
      return;
    }
    cb(null, true);
  },
});

// ---------- Auth status & one-time first-run setup ----------
router.get('/auth/status', authRateLimiter, async (_req, res, next) => {
  try {
    const adminCount = await countAdmins();
    const needsSetup = adminCount === 0 && !isEnvAdminConfigured();
    res.json({ success: true, data: { needsSetup } });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/setup', authRateLimiter, async (req, res, next) => {
  try {
    const adminCount = await countAdmins();
    if (adminCount > 0 || isEnvAdminConfigured()) {
      res.status(403).json({
        success: false,
        message: 'Admin account is already configured. Please sign in.',
      });
      return;
    }
    const parsed = adminSetupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid setup data',
      });
      return;
    }
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const admin = await createAdmin({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
    });
    await touchAdminLogin(admin.id);
    const token = signAdminToken({ sub: admin.id, email: admin.email, role: 'admin' });
    res.status(201).json({
      success: true,
      data: {
        token,
        admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
      },
      message: 'Admin account created successfully.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = adminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid email or password',
      });
      return;
    }
    const email = parsed.data.email.trim().toLowerCase();
    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envPassword = process.env.ADMIN_PASSWORD;

    let admin = await findAdminByEmail(email);

    // Configured env credentials always take precedence when matched
    if (envEmail && envPassword && email === envEmail) {
      const providedBuf = Buffer.from(parsed.data.password);
      const expectedBuf = Buffer.from(envPassword);
      const envMatch =
        providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf);
      if (!envMatch) {
        res.status(401).json({ success: false, message: 'Invalid email or password' });
        return;
      }
      if (!admin) {
        const hash = await bcrypt.hash(envPassword, 10);
        admin = await createAdmin({
          name: process.env.ADMIN_NAME?.trim() || 'Store Admin',
          email: envEmail,
          passwordHash: hash,
        });
      }
      await touchAdminLogin(admin.id);
      const token = signAdminToken({ sub: admin.id, email: admin.email, role: 'admin' });
      res.json({
        success: true,
        data: { token, admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } },
      });
      return;
    }

    if (!admin || !admin.isActive) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }
    const valid = await bcrypt.compare(parsed.data.password, admin.passwordHash);
    if (!valid) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }
    await touchAdminLogin(admin.id);
    const token = signAdminToken({ sub: admin.id, email: admin.email, role: 'admin' });
    res.json({
      success: true,
      data: { token, admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/logout', (_req, res) => {
  res.json({ success: true, message: 'Signed out successfully' });
});

router.get('/auth/me', requireAdminAuth, (req: AuthenticatedRequest, res) => {
  res.json({ success: true, data: req.admin });
});

// All routes below require authenticated admin Bearer token
router.use(requireAdminAuth);

router.get('/dashboard/stats', async (_req, res, next) => {
  try {
    const stats = await getDashboardStats();
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
});

// ---------- Categories ----------
router.get('/categories', async (_req, res, next) => {
  try {
    res.json({ success: true, data: await listCategories(false) });
  } catch (err) {
    next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const parsed = categoryInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || 'Invalid category data' });
      return;
    }
    const created = await createCategory(parsed.data);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const parsed = categoryInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || 'Invalid category update' });
      return;
    }
    const updated = await updateCategory(req.params.id, parsed.data);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    const ok = await deleteCategory(req.params.id);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
});

// ---------- Products ----------
router.get('/products', async (_req, res, next) => {
  try {
    res.json({ success: true, data: await listProducts({ onlyActive: false }) });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:id', async (req, res, next) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const parsed = productInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || 'Invalid product data' });
      return;
    }
    const created = await createProduct(parsed.data);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    const parsed = productInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || 'Invalid product update' });
      return;
    }
    const updated = await updateProduct(req.params.id, parsed.data);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const ok = await deleteProduct(req.params.id);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
});

// ---------- Price List ----------
router.get('/price-list', async (_req, res, next) => {
  try {
    res.json({ success: true, data: await listPriceList(false) });
  } catch (err) {
    next(err);
  }
});

router.post('/price-list', async (req, res, next) => {
  try {
    const parsed = priceListInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || 'Invalid price-list entry' });
      return;
    }
    const created = await createPriceListItem(parsed.data);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.put('/price-list/:id', async (req, res, next) => {
  try {
    const parsed = priceListInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || 'Invalid price-list update' });
      return;
    }
    const updated = await updatePriceListItem(req.params.id, parsed.data);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Price-list entry not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/price-list/:id', async (req, res, next) => {
  try {
    const ok = await deletePriceListItem(req.params.id);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Price-list entry not found' });
      return;
    }
    res.json({ success: true, message: 'Price-list entry deleted' });
  } catch (err) {
    next(err);
  }
});

// ---------- Enquiries ----------
router.get('/enquiries', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    res.json({ success: true, data: await listEnquiries({ status, search }) });
  } catch (err) {
    next(err);
  }
});

router.get('/enquiries/:id', async (req, res, next) => {
  try {
    const enquiry = await getEnquiryById(req.params.id);
    if (!enquiry) {
      res.status(404).json({ success: false, message: 'Enquiry not found' });
      return;
    }
    res.json({ success: true, data: enquiry });
  } catch (err) {
    next(err);
  }
});

router.patch('/enquiries/:id/status', async (req, res, next) => {
  try {
    const parsed = enquiryStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: 'Invalid enquiry status' });
      return;
    }
    const updated = await updateEnquiryStatus(req.params.id, parsed.data.status);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Enquiry not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/enquiries/:id/notes', async (req, res, next) => {
  try {
    const parsed = enquiryNotesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: 'Invalid admin notes' });
      return;
    }
    const updated = await updateEnquiryNotes(req.params.id, parsed.data.adminNotes);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Enquiry not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// ---------- Business Settings ----------
router.get('/settings', async (_req, res, next) => {
  try {
    res.json({ success: true, data: await getSettings() });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const parsed = businessSettingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || 'Invalid settings payload' });
      return;
    }
    const updated = await updateSettings(parsed.data);
    res.json({ success: true, data: updated, message: 'Business settings saved.' });
  } catch (err) {
    next(err);
  }
});

// ---------- Image Upload ----------
router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ success: false, message: 'Please select an image file to upload' });
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, req.file.filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(400).json({ success: false, message: 'Invalid upload path' });
    return;
  }
  res.status(201).json({
    success: true,
    data: { url: `/uploads/${req.file.filename}`, filename: req.file.filename },
  });
});

export default router;
