import { z } from 'zod';

export const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) =>
      val === '' ||
      val.startsWith('/') ||
      /^https?:\/\//i.test(val),
    { message: 'URL must be a relative path or http(s) URL' }
  );

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(500).optional().default(''),
  image: safeUrlSchema.optional().default(''),
  isActive: z.boolean().optional().default(true),
  displayOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(140).optional(),
  description: z.string().trim().max(800).optional().default(''),
  categoryId: z.string().trim().min(1).max(100),
  image: safeUrlSchema.optional().default(''),
  sizeOrSpecification: z.string().trim().max(120).optional().default(''),
  price: z.number().finite().min(0).max(1_000_000),
  priceUnit: z.string().trim().min(1).max(30),
  isStartingPrice: z.boolean().optional().default(false),
  minimumOrderQuantity: z.number().int().min(1).max(1_000_000).optional().default(1),
  isPriceConfirmed: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  displayOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export const priceListInputSchema = z.object({
  productId: z.string().trim().max(100).optional().default(''),
  displayName: z.string().trim().min(2).max(140),
  specification: z.string().trim().max(140).optional().default(''),
  amount: z.number().finite().min(0).max(1_000_000),
  unit: z.string().trim().min(1).max(30),
  isStartingPrice: z.boolean().optional().default(false),
  isPriceConfirmed: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  displayOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export const bulkEnquirySchema = z.object({
  businessName: z.string().trim().min(2, 'Please enter your name or business name').max(150),
  customerName: z.string().trim().max(120).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
  email: z.string().trim().email('Invalid email').or(z.literal('')).optional().default(''),
  productRequirement: z.string().trim().min(2, 'Please select or enter a product requirement').max(500),
  lookingForProduct: z.enum(['Yes', 'No']).optional(),
  productEnquiry: z.enum(['Yes', 'No']).optional(),
  materialEnquiry: z.string().trim().max(1000).optional(),
  remarks: z.string().trim().max(2000).optional(),
  quantity: z.coerce.number().int().positive('Quantity must be a positive number').max(10_000_000),
  quantityUnit: z.string().trim().max(30).optional().default('pcs'),
  notes: z.string().trim().max(1000).optional().default(''),
  enquiryType: z.enum(['bulk', 'product']).optional().default('bulk'),
});

export const cartEnquirySchema = z.object({
  businessName: z.string().trim().min(2, 'Please enter your name or business name').max(150).optional().default('Storefront Cart Enquiry'),
  customerName: z.string().trim().max(120).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
  email: z.string().trim().email().or(z.literal('')).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  items: z
    .array(
      z.object({
        source: z.enum(['product', 'pricelist']).optional().default('product'),
        id: z.string().trim().min(1).max(100),
        quantity: z.coerce.number().int().min(1).max(1_000_000),
      })
    )
    .min(1, 'Cart cannot be empty')
    .max(50),
});

export const enquiryStatusSchema = z.object({
  status: z.enum(['New', 'Contacted', 'In Progress', 'Completed', 'Cancelled']),
});

export const enquiryNotesSchema = z.object({
  adminNotes: z.string().trim().max(2000),
});

export const businessSettingsUpdateSchema = z.object({
  companyName: z.string().trim().min(2).max(120).optional(),
  headerBrandTitle: z.string().trim().min(2).max(80).optional(),
  headerBrandSubtitle: z.string().trim().max(120).optional(),
  logo: safeUrlSchema.optional(),
  logoIcon: safeUrlSchema.optional(),
  tagline: z.string().trim().max(200).optional(),
  announcementText: z.string().trim().max(300).optional(),
  heroBadge: z.string().trim().max(100).optional(),
  heroTitleLine1: z.string().trim().max(100).optional(),
  heroTitleLine2: z.string().trim().max(100).optional(),
  heroDescription: z.string().trim().max(400).optional(),
  heroImage: safeUrlSchema.optional(),
  featuredProductId: z.string().trim().max(100).optional(),
  primaryBusinessName: z.string().trim().max(120).optional(),
  primaryContactNumbers: z.string().trim().max(120).optional(),
  secondaryBusinessName: z.string().trim().max(120).optional(),
  secondaryContactNumbers: z.string().trim().max(120).optional(),
  whatsappNumber: z.string().trim().max(25).optional(),
  email: z.string().trim().email().or(z.literal('')).optional(),
  website: z.string().trim().max(200).optional(),
  address: z.string().trim().max(300).optional(),
  footerNote: z.string().trim().max(200).optional(),
  detailsVerified: z.boolean().optional(),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(200),
});

export const adminSetupSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(200),
});

const BLOCKED_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'testing.com',
  'fake.com',
  'abc.com',
  'xyz.com',
  'sample.com',
  'invalid.com',
  'localhost',
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  'yopmail.com',
  '10minutemail.com',
  'trashmail.com',
  'sharklasers.com',
  'throwawaymail.com',
]);

export const customerSignInSchema = z.object({
  ownerName: z
    .string()
    .trim()
    .min(2, 'Please enter the owner name (at least 2 characters).')
    .max(100, 'Owner name is too long.')
    .refine((val) => /[A-Za-z]/.test(val), {
      message: 'Please enter a valid owner name.',
    }),
  mobileNumber: z
    .string()
    .trim()
    .transform((val) => {
      const digits = val.replace(/\D+/g, '');
      if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
      if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
      return digits;
    })
    .refine((digits) => /^[6-9]\d{9}$/.test(digits), {
      message: 'Please enter a valid 10-digit mobile number.',
    }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.')
    .max(160)
    .refine(
      (email) => {
        const parts = email.split('@');
        if (parts.length !== 2) return false;
        const [local, domain] = parts;
        if (!local || local.length < 2) return false;
        if (!domain || !domain.includes('.')) return false;
        const tld = domain.split('.').pop() || '';
        if (tld.length < 2 || !/^[a-z]+$/.test(tld)) return false;
        if (BLOCKED_EMAIL_DOMAINS.has(domain)) return false;
        return true;
      },
      { message: 'Please enter a real, existing email address (not a sample or temporary email).' }
    ),
});
