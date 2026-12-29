import { z } from "zod";

const trim = (value) => typeof value === "string" ? value.trim() : value;
const optionalString = (max) => z.preprocess((value) => value === "" ? null : typeof value === "string" ? value.trim() || null : value, z.string().max(max).nullable().optional());
const mobileSchema = z.preprocess((value) => typeof value === "string" ? value.trim().replace(/[\s()-]/g, "") : value,
  z.string().regex(/^(?:\+91)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."));
const normalizedMobile = (value) => value?.startsWith("+91") ? value.slice(3) : value;
const optionalMobileSchema = z.preprocess((value) => value === "" || value == null ? null : typeof value === "string" ? value.trim().replace(/[\s()-]/g, "") : value,
  z.union([z.null(), z.string().regex(/^(?:\+91)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number.")]).optional());
const vendorSchema = z.object({
  name: z.preprocess(trim, z.string().min(1, "Vendor Name is required.").max(160)),
  code: z.preprocess((value) => typeof value === "string" ? value.trim().toUpperCase() : value, z.string().min(1, "Vendor Code is required.").max(40).regex(/^[A-Z0-9][A-Z0-9_-]*$/, "Use letters, numbers, hyphens or underscores for the code.")),
  vendorType: z.enum(["GOODS_SUPPLIER", "SERVICE_PROVIDER", "BOTH"]),
  contactPerson: optionalString(160),
  mobile: mobileSchema,
  alternateMobile: optionalMobileSchema,
  email: z.preprocess((value) => value === "" ? null : typeof value === "string" ? value.trim().toLowerCase() || null : value, z.union([z.null(), z.string().email("Enter a valid email address.").max(254)]).optional()),
  addressLine1: z.preprocess(trim, z.string().min(1, "Address Line 1 is required.").max(240)),
  addressLine2: optionalString(240),
  city: z.preprocess(trim, z.string().min(1, "City is required.").max(120)),
  state: z.preprocess(trim, z.string().min(1, "State is required.").max(120)),
  pinCode: z.preprocess(trim, z.string().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN Code.")),
  country: z.preprocess((value) => typeof value === "string" ? value.trim() || "India" : value, z.string().min(1).max(100)).default("India"),
  gstNumber: z.preprocess((value) => value === "" ? null : typeof value === "string" ? value.trim().toUpperCase() || null : value,
    z.union([z.null(), z.string().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "Enter a valid GST Number.").max(15)]).optional()),
  panNumber: z.preprocess((value) => value === "" ? null : typeof value === "string" ? value.trim().toUpperCase() || null : value,
    z.union([z.null(), z.string().regex(/^[A-Z]{5}\d{4}[A-Z]$/, "Enter a valid PAN Number.")]).optional()),
  website: z.preprocess((value) => {
    if (typeof value !== "string" || !value.trim()) return null;
    const trimmed = value.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  }, z.union([z.null(), z.string().url("Enter a valid website URL.").max(300)]).optional()),
  bankName: optionalString(160),
  bankAccountHolderName: optionalString(160),
  accountNumber: optionalString(34),
  ifscCode: z.preprocess((value) => value === "" ? null : typeof value === "string" ? value.trim().toUpperCase() || null : value,
    z.union([z.null(), z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid IFSC Code.")]).optional()),
  remarks: optionalString(4000),
  isActive: z.boolean().optional(),
});

const fail = (res, status, error, details) => res.status(status).json({ error, ...(details ? { details } : {}) });
const queryText = (value) => typeof value === "string" ? value.trim() : "";
const positiveInt = (value, fallback, max) => Math.max(1, Math.min(max, Number.parseInt(value, 10) || fallback));
const serialize = (row) => row;

export function registerVendorRoutes(app, prisma) {
  app.get("/api/inventory/vendors", async (req, res, next) => {
    const search = queryText(req.query.search);
    const mobileDigits = search.replace(/\D/g, "");
    const mobileSearch = mobileDigits.length === 12 && mobileDigits.startsWith("91") ? mobileDigits.slice(2) : mobileDigits;
    const status = ["ALL", "ACTIVE", "INACTIVE"].includes(req.query.status) ? req.query.status : "ALL";
    const vendorType = ["ALL", "GOODS_SUPPLIER", "SERVICE_PROVIDER", "BOTH"].includes(req.query.vendorType) ? req.query.vendorType : "ALL";
    const page = positiveInt(req.query.page, 1, 100000);
    const pageSize = positiveInt(req.query.pageSize, 10, 100);
    const where = {
      schoolId: req.auth.schoolId,
      ...(status === "ALL" ? {} : { isActive: status === "ACTIVE" }),
      ...(vendorType === "ALL" ? {} : { vendorType }),
      ...(search ? { OR: [{ name: { contains: search } }, { code: { contains: search } }, { mobile: { contains: search } }, ...(mobileSearch ? [{ mobile: { contains: mobileSearch } }] : [])] } : {}),
    };
    try {
      const [items, total] = await Promise.all([
        prisma.vendor.findMany({ where, include: { createdBy: { select: { username: true } }, updatedBy: { select: { username: true } } }, orderBy: [{ name: "asc" }, { code: "asc" }], skip: (page - 1) * pageSize, take: pageSize }),
        prisma.vendor.count({ where }),
      ]);
      res.json({ items: items.map(serialize), page, pageSize, total });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/vendors/:id", async (req, res, next) => {
    try {
      const vendor = await prisma.vendor.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: {
        createdBy: { select: { username: true } }, updatedBy: { select: { username: true } },
        purchaseOrders: { where: { status: "APPROVED" }, select: { id: true, poNumber: true, orderDate: true, grandTotal: true, status: true }, orderBy: [{ orderDate: "desc" }, { createdAt: "desc" }] },
      } });
      if (!vendor) return fail(res, 404, "Vendor not found in your school.");
      res.json(serialize(vendor));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/vendors", async (req, res, next) => {
    const parsed = vendorSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the highlighted fields.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    const data = parsed.data;
    try {
      const vendor = await prisma.vendor.create({ data: { ...data, mobile: normalizedMobile(data.mobile), alternateMobile: normalizedMobile(data.alternateMobile), schoolId: req.auth.schoolId, isActive: data.isActive ?? true, createdById: req.auth.id } });
      res.status(201).json(serialize(vendor));
    } catch (error) {
      if (error.code === "P2002") return fail(res, 409, "A Vendor with this code already exists in your school.");
      next(error);
    }
  });

  app.patch("/api/inventory/vendors/:id", async (req, res, next) => {
    const parsed = vendorSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the highlighted fields.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const current = await prisma.vendor.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Vendor not found in your school.");
      const data = parsed.data;
      const vendor = await prisma.vendor.update({ where: { id: current.id }, data: { ...data, mobile: normalizedMobile(data.mobile), alternateMobile: normalizedMobile(data.alternateMobile), updatedById: req.auth.id } });
      res.json(serialize(vendor));
    } catch (error) {
      if (error.code === "P2002") return fail(res, 409, "A Vendor with this code already exists in your school.");
      next(error);
    }
  });

  app.patch("/api/inventory/vendors/:id/status", async (req, res, next) => {
    if (typeof req.body?.isActive !== "boolean") return fail(res, 400, "Choose Active or Inactive status.");
    try {
      const current = await prisma.vendor.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Vendor not found in your school.");
      const vendor = await prisma.vendor.update({ where: { id: current.id }, data: { isActive: req.body.isActive, updatedById: req.auth.id } });
      res.json(serialize(vendor));
    } catch (error) { next(error); }
  });
}
