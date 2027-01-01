import { promises as dns } from 'dns';
import { Router } from 'express';
import {
  createEnquiry,
  getPriceListItemById,
  getProductById,
  getSettings,
  getStorageMode,
  listCategories,
  listPriceList,
  listProducts,
} from '../services/repository.ts';
import { buildWhatsappUrl } from '../utils/helpers.ts';
import { enquiryRateLimiter } from '../middleware/auth.ts';
import { bulkEnquirySchema, cartEnquirySchema, customerSignInSchema } from '../validators/schemas.ts';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    storageMode: getStorageMode(),
    timestamp: new Date().toISOString(),
  });
});

router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await getSettings();
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await listCategories(true);
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const categoryId = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const products = await listProducts({ onlyActive: true, categoryId, search });
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:id', async (req, res, next) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product || !product.isActive) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
});

router.get('/price-list', async (_req, res, next) => {
  try {
    const priceList = await listPriceList(true);
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.json({ success: true, data: priceList });
  } catch (err) {
    next(err);
  }
});

router.post('/enquiries', enquiryRateLimiter, async (req, res, next) => {
  try {
    const parsed = bulkEnquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid enquiry details',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }
    const { businessName, customerName, phone, email, productRequirement, quantity, quantityUnit, notes, enquiryType } =
      parsed.data;

    const enquiry = await createEnquiry({
      enquiryType,
      businessName,
      customerName,
      phone,
      email,
      productRequirement,
      quantity,
      quantityUnit,
      notes,
    });

    const settings = await getSettings();
    const messageLines = [
      `Hello ${settings.primaryBusinessName || settings.companyName},`,
      `Bulk Order Enquiry (${enquiry.referenceNumber})`,
      `Business / Name: ${businessName}`,
      `Product Requirement: ${productRequirement}`,
      `Quantity: ${quantity} ${quantityUnit}`,
    ];
    if (phone) messageLines.push(`Phone: ${phone}`);
    if (notes) messageLines.push(`Notes: ${notes}`);

    const whatsappUrl = buildWhatsappUrl(settings.whatsappNumber, messageLines.join('\n'));

    res.status(201).json({
      success: true,
      data: {
        id: enquiry.id,
        referenceNumber: enquiry.referenceNumber,
        whatsappUrl,
        createdAt: enquiry.createdAt,
      },
      message: `Enquiry ${enquiry.referenceNumber} saved successfully.`,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/enquiries/cart', enquiryRateLimiter, async (req, res, next) => {
  try {
    const parsed = cartEnquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid cart enquiry',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const verifiedItems: Array<{
      itemId: string;
      name: string;
      unitPrice: number;
      unit: string;
      quantity: number;
      lineTotal: number;
    }> = [];
    const unavailableItems: string[] = [];

    // Revalidate every price & availability strictly from database records
    for (const reqItem of parsed.data.items) {
      if (reqItem.source === 'pricelist') {
        const pl = await getPriceListItemById(reqItem.id);
        if (!pl || !pl.isActive) {
          unavailableItems.push(reqItem.id);
          continue;
        }
        const lineTotal = Number((pl.amount * reqItem.quantity).toFixed(2));
        verifiedItems.push({
          itemId: pl.id,
          name: pl.displayName,
          unitPrice: pl.amount,
          unit: pl.unit,
          quantity: reqItem.quantity,
          lineTotal,
        });
      } else {
        const product = await getProductById(reqItem.id);
        if (!product || !product.isActive) {
          unavailableItems.push(reqItem.id);
          continue;
        }
        const lineTotal = Number((product.price * reqItem.quantity).toFixed(2));
        verifiedItems.push({
          itemId: product.id,
          name: product.name,
          unitPrice: product.price,
          unit: product.priceUnit,
          quantity: reqItem.quantity,
          lineTotal,
        });
      }
    }

    if (unavailableItems.length > 0) {
      res.status(409).json({
        success: false,
        message: 'Some items in your cart are currently unavailable. Please review your cart and try again.',
        unavailableIds: unavailableItems,
      });
      return;
    }

    const estimatedTotal = Number(verifiedItems.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2));
    const totalQty = verifiedItems.reduce((sum, i) => sum + i.quantity, 0);
    const summary = verifiedItems.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(', ');

    const enquiry = await createEnquiry({
      enquiryType: 'cart',
      businessName: parsed.data.businessName,
      customerName: parsed.data.customerName,
      phone: parsed.data.phone,
      email: parsed.data.email,
      items: verifiedItems,
      productRequirement: summary.slice(0, 200),
      quantity: totalQty,
      quantityUnit: 'items',
      estimatedTotal,
      notes: parsed.data.notes,
    });

    const settings = await getSettings();
    const lines = [
      `Hello ${settings.primaryBusinessName || settings.companyName},`,
      `Cart Order Enquiry (${enquiry.referenceNumber})`,
      ...verifiedItems.map(
        (i) => `- ${i.name}: ${i.quantity} ${i.unit} x Rs.${i.unitPrice.toFixed(2)} = Rs.${i.lineTotal.toFixed(2)}`
      ),
      `Estimated Subtotal: Rs.${estimatedTotal.toFixed(2)} (indicative)`,
    ];
    if (parsed.data.businessName && parsed.data.businessName !== 'Storefront Cart Enquiry') {
      lines.push(`Business / Name: ${parsed.data.businessName}`);
    }
    if (parsed.data.phone) lines.push(`Phone: ${parsed.data.phone}`);
    if (parsed.data.notes) lines.push(`Notes: ${parsed.data.notes}`);

    const whatsappUrl = buildWhatsappUrl(settings.whatsappNumber, lines.join('\n'));

    res.status(201).json({
      success: true,
      data: {
        id: enquiry.id,
        referenceNumber: enquiry.referenceNumber,
        items: verifiedItems,
        estimatedTotal,
        whatsappUrl,
        createdAt: enquiry.createdAt,
      },
      message: `Order enquiry ${enquiry.referenceNumber} saved.`,
    });
  } catch (err) {
    next(err);
  }
});

async function verifyEmailDomainExists(email: string): Promise<'valid' | 'invalid' | 'unavailable'> {
  const domain = email.split('@')[1];
  if (!domain) return 'invalid';

  try {
    const mxRecords = await dns.resolveMx(domain);
    if (Array.isArray(mxRecords) && mxRecords.length > 0) {
      // Null MX (RFC 7505) means the domain explicitly does not accept mail
      const usable = mxRecords.some((r) => r.exchange && r.exchange.trim() !== '' && r.exchange.trim() !== '.');
      return usable ? 'valid' : 'invalid';
    }
    return 'invalid';
  } catch (err: any) {
    const code = err?.code;
    if (code === 'ENOTFOUND' || code === 'ENODATA' || code === 'EBADNAME') {
      return 'invalid';
    }
    if (code === 'ETIMEOUT' || code === 'EAI_AGAIN' || code === 'ECONNREFUSED') {
      return 'unavailable';
    }
    return 'invalid';
  }
}

router.post('/customer/sign-in', enquiryRateLimiter, async (req, res, next) => {
  try {
    const parsed = customerSignInSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Please check your sign-in details.',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { ownerName, mobileNumber, email } = parsed.data;
    const domainCheck = await verifyEmailDomainExists(email);
    if (domainCheck === 'invalid') {
      res.status(400).json({
        success: false,
        message: 'This email domain does not exist or cannot receive emails. Please enter your actual existing email ID.',
      });
      return;
    }

    res.json({
      success: true,
      data: {
        ownerName,
        mobileNumber,
        email,
        emailDomainVerified: domainCheck === 'valid',
        signedInAt: new Date().toISOString(),
      },
      message: `Welcome, ${ownerName}!`,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
