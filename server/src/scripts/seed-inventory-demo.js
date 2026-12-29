import "dotenv/config";
import express from "express";
import supertest from "supertest";
import { prisma } from "../db.js";
import { registerInventoryRoutes } from "../routes/inventory.js";
import { registerVendorRoutes } from "../routes/vendors.js";
import { registerPurchaseRequisitionRoutes } from "../routes/purchaseRequisitions.js";
import { registerPurchaseOrderRoutes } from "../routes/purchaseOrders.js";
import { registerGoodsReceiptRoutes } from "../routes/goodsReceipts.js";
import { registerInventoryOperationRoutes } from "../routes/inventoryOperations.js";

const TARGET_USERNAME = "admin-firstschool-7660";
const DEMO_DATE = "2026-12-29";
const prefix = "DEMO-";

async function main() {
  const admin = await prisma.portalUser.findUnique({ where: { username: TARGET_USERNAME } });
  if (!admin?.isActive || admin.role !== "SCHOOL_ADMIN" || !admin.schoolId) throw new Error(`Active School Admin ${TARGET_USERNAME} was not found.`);
  const academicYear = await prisma.academicYear.findFirst({ where: { schoolId: admin.schoolId, isArchived: false }, orderBy: [{ isActive: "desc" }, { startsOn: "desc" }] });
  if (!academicYear) throw new Error("This school needs an existing Academic Year before consumable issues can be created. No records were added.");

  // Run the real inventory route handlers in-process, with the target admin
  // resolved from the existing portal account. No HTTP listener is opened.
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { req.auth = admin; next(); });
  registerInventoryRoutes(app, prisma);
  registerVendorRoutes(app, prisma);
  registerPurchaseRequisitionRoutes(app, prisma);
  registerPurchaseOrderRoutes(app, prisma);
  registerGoodsReceiptRoutes(app, prisma);
  registerInventoryOperationRoutes(app, prisma);
  const agent = supertest(app);
  async function api(method, path, body) {
    let call = agent[method](path);
    if (body !== undefined) call = call.send(body);
    const response = await call;
    if (response.status < 200 || response.status >= 300) throw new Error(`${method.toUpperCase()} ${path}: HTTP ${response.status}: ${response.body?.error || JSON.stringify(response.body)}`);
    return response.body;
  }
  const pageList = async (path) => (await api("get", `${path}${path.includes("?") ? "&" : "?"}page=1&pageSize=100`)).items || [];
  async function ensureMaster(path, body) {
    const rows = await pageList(`/api/inventory/${path}`);
    return rows.find((row) => row.code === body.code) || api("post", `/api/inventory/${path}`, body);
  }

  const units = [];
  for (const [code, name] of [["DEMO-PCS", "DEMO Pieces"], ["DEMO-BOX", "DEMO Box"], ["DEMO-PKT", "DEMO Packet"], ["DEMO-KG", "DEMO Kilogram"], ["DEMO-SET", "DEMO Set"]]) units.push(await ensureMaster("units", { code, name, description: "DEMO inventory sample", isActive: true }));
  const categories = [];
  for (const [code, name] of [["DEMO-CAT-01", "DEMO Stationery"], ["DEMO-CAT-02", "DEMO Furniture"], ["DEMO-CAT-03", "DEMO Computer Equipment"], ["DEMO-CAT-04", "DEMO Laboratory"], ["DEMO-CAT-05", "DEMO Sports Equipment"]]) categories.push(await ensureMaster("categories", { code, name, description: "DEMO inventory sample", isActive: true }));
  const stores = [];
  for (const [code, name] of [["DEMO-STORE-01", "DEMO Main Store"], ["DEMO-STORE-02", "DEMO Stationery Store"], ["DEMO-STORE-03", "DEMO Computer Store"], ["DEMO-STORE-04", "DEMO Lab Store"], ["DEMO-STORE-05", "DEMO Sports Store"]]) stores.push(await ensureMaster("stores", { code, name, locationDescription: "DEMO inventory location", responsiblePerson: "DEMO Inventory Admin", isActive: true }));
  const departments = [];
  for (const [code, name] of [["DEMO-DEPT-01", "DEMO Administration"], ["DEMO-DEPT-02", "DEMO Science"], ["DEMO-DEPT-03", "DEMO Computer Lab"], ["DEMO-DEPT-04", "DEMO Sports"], ["DEMO-DEPT-05", "DEMO Library"]]) departments.push(await ensureMaster("departments", { code, name, isActive: true }));
  const vendors = [];
  for (let i = 1; i <= 5; i += 1) {
    const code = `DEMO-V${String(i).padStart(3, "0")}`;
    const rows = await pageList("/api/inventory/vendors");
    vendors.push(rows.find((row) => row.code === code) || await api("post", "/api/inventory/vendors", {
      code, name: `DEMO School Supplier ${i}`, vendorType: "GOODS_SUPPLIER", contactPerson: `DEMO Contact ${i}`,
      mobile: `98765000${String(i).padStart(2, "0")}`, email: `demo-vendor-${i}@example.invalid`, addressLine1: `DEMO ${100 + i} Inventory Road`,
      city: "Pune", state: "Maharashtra", pinCode: "411001", country: "India", remarks: "DEMO inventory sample", isActive: true,
    }));
  }

  const itemSpecs = [
    ...Array.from({ length: 5 }, (_, index) => ({ code: `DEMO-ITEM-C${String(index + 1).padStart(2, "0")}`, name: `DEMO Consumable ${index + 1}`, itemType: "CONSUMABLE", category: categories[index], unit: units[index], minimumStockLevel: [4, 3, 2, 3, 2][index], reorderLevel: [6, 5, 4, 5, 4][index] })),
    ...Array.from({ length: 5 }, (_, index) => ({ code: `DEMO-ITEM-A${String(index + 1).padStart(2, "0")}`, name: `DEMO Fixed Asset ${index + 1}`, itemType: "FIXED_ASSET", category: categories[(index + 1) % categories.length], unit: units[4], minimumStockLevel: null, reorderLevel: null })),
  ];
  const items = [];
  for (const spec of itemSpecs) items.push(await ensureMaster("items", { code: spec.code, name: spec.name, categoryId: spec.category.id, itemType: spec.itemType, unitId: spec.unit.id, description: "DEMO inventory sample; created by the inventory demo seed.", minimumStockLevel: spec.minimumStockLevel, reorderLevel: spec.reorderLevel, defaultStoreId: stores[0].id, isActive: true }));

  async function getByNumber(path, queryKey, numberKey, numberValue) {
    const rows = await api("get", `${path}?${queryKey}=${encodeURIComponent(numberValue)}&page=1&pageSize=100`);
    return (rows.items || []).find((row) => row[numberKey] === numberValue) || null;
  }
  async function ensureApprovedRequisition(index, item) {
    const numberValue = `DEMO-PR-${String(index).padStart(3, "0")}`;
    let row = await getByNumber("/api/inventory/requisitions", "requisitionNumber", "requisitionNumber", numberValue);
    if (!row) row = await api("post", "/api/inventory/requisitions", { requisitionNumber: numberValue, requisitionDate: DEMO_DATE, departmentId: departments[(index - 1) % departments.length].id, requiredDate: DEMO_DATE, purpose: `DEMO purchase requisition ${index}`, academicYearId: academicYear.id, remarks: "DEMO seed", submit: true, items: [{ itemId: item.id, quantity: index <= 3 ? 10 - index : 2, note: "DEMO requisition item" }] });
    if (row.status === "DRAFT") row = await api("post", `/api/inventory/requisitions/${row.id}/submit`, {});
    if (row.status === "SUBMITTED") row = await api("post", `/api/inventory/requisitions/${row.id}/approve`, {});
    if (row.status !== "APPROVED") throw new Error(`${numberValue} already exists in ${row.status}; it was left unchanged.`);
    if (!row.items?.length) row = await api("get", `/api/inventory/requisitions/${row.id}`);
    return row;
  }
  async function ensureApprovedPO(index, requisition, item, vendor) {
    const numberValue = `DEMO-PO-${String(index).padStart(3, "0")}`;
    let row = await getByNumber("/api/inventory/purchase-orders", "poNumber", "poNumber", numberValue);
    if (!row) {
      const prLine = requisition.items.find((line) => line.itemId === item.id);
      if (!prLine) throw new Error(`${numberValue} cannot link to its DEMO requisition item.`);
      row = await api("post", "/api/inventory/purchase-orders", { poNumber: numberValue, requisitionId: requisition.id, vendorId: vendor.id, orderDate: DEMO_DATE, expectedDeliveryDate: DEMO_DATE, deliveryStoreId: stores[0].id, terms: "DEMO sample terms", remarks: "DEMO seed", items: [{ requisitionItemId: prLine.id, quantity: Number(prLine.quantity), rate: index * 100, taxPercent: 18 }] });
    }
    if (row.status === "DRAFT") row = await api("post", `/api/inventory/purchase-orders/${row.id}/submit`, {});
    if (row.status === "SUBMITTED") row = await api("post", `/api/inventory/purchase-orders/${row.id}/approve`, {});
    if (row.status !== "APPROVED") throw new Error(`${numberValue} already exists in ${row.status}; it was left unchanged.`);
    if (!row.items?.length) row = await api("get", `/api/inventory/purchase-orders/${row.id}`);
    return row;
  }
  async function ensurePostedGRN(index, order) {
    const numberValue = `DEMO-GRN-${String(index).padStart(3, "0")}`;
    let row = await getByNumber("/api/inventory/grn", "grnNumber", "grnNumber", numberValue);
    if (!row) {
      const line = order.items[0]; const qty = Number(line.quantity);
      row = await api("post", "/api/inventory/grn", { grnNumber: numberValue, purchaseOrderId: order.id, storeId: stores[0].id, receivedDate: DEMO_DATE, vendorInvoiceNumber: `DEMO-INV-${String(index).padStart(3, "0")}`, invoiceDate: DEMO_DATE, remarks: "DEMO posted receipt", items: [{ purchaseOrderItemId: line.id, receivedNow: qty, acceptedQuantity: qty, rejectedQuantity: 0, rejectionReason: "" }] });
    }
    if (row.status === "DRAFT") row = await api("post", `/api/inventory/grn/${row.id}/post`, {});
    if (row.status !== "POSTED") throw new Error(`${numberValue} already exists in ${row.status}; it was left unchanged.`);
    return api("get", `/api/inventory/grn/${row.id}`);
  }

  const requisitions = []; const purchaseOrders = []; const goodsReceipts = [];
  const workflowItems = [...items.slice(0, 5), items[5], items[6]];
  for (let index = 1; index <= workflowItems.length; index += 1) {
    const item = workflowItems[index - 1];
    requisitions.push(await ensureApprovedRequisition(index, item));
    purchaseOrders.push(await ensureApprovedPO(index, requisitions[index - 1], item, vendors[(index - 1) % vendors.length]));
    goodsReceipts.push(await ensurePostedGRN(index, purchaseOrders[index - 1]));
  }

  const openingApprovals = await api("get", "/api/inventory/stock/approvals");
  for (let index = 1; index <= 5; index += 1) {
    const item = items[index - 1]; const reason = `DEMO-OPENING-${String(index).padStart(2, "0")}`;
    let approval = (openingApprovals.items || []).find((row) => row.schoolId === admin.schoolId && row.createdById === admin.id && row.inventoryItemId === item.id && row.storeId === stores[1].id && row.reason === reason);
    if (!approval) approval = await api("post", "/api/inventory/stock/approvals", { requestType: "OPENING", inventoryItemId: item.id, storeId: stores[1].id, direction: "IN", quantity: [4, 3, 1, 1, 1][index - 1], reason });
    if (approval.status === "PENDING") approval = await api("post", `/api/inventory/stock/approvals/${approval.id}/approve`, {});
    if (approval.status !== "APPROVED") throw new Error(`${reason} is ${approval.status}; it was left unchanged.`);
  }

  const transferNumber = "DEMO-TR-001";
  if (!await prisma.inventoryStockTransfer.findFirst({ where: { schoolId: admin.schoolId, transferNumber } })) await api("post", "/api/inventory/stock/transfers", { transferNumber, inventoryItemId: items[0].id, fromStoreId: stores[0].id, toStoreId: stores[2].id, quantity: 1, transferDate: DEMO_DATE, reason: "DEMO inter-store transfer" });
  const stockReturnNumber = "DEMO-RT-001";
  if (!await prisma.inventoryStockReturn.findFirst({ where: { schoolId: admin.schoolId, returnNumber: stockReturnNumber } })) await api("post", "/api/inventory/stock/returns", { returnNumber: stockReturnNumber, inventoryItemId: items[1].id, storeId: stores[0].id, quantity: 1, returnDate: DEMO_DATE, reason: "DEMO unused stock returned" });

  const issueDefinitions = [
    { number: "DEMO-ISS-001", item: items[0], quantity: 2, department: departments[0] },
    { number: "DEMO-ISS-002", item: items[1], quantity: 2, department: departments[1] },
    { number: "DEMO-ISS-003", item: items[2], quantity: 1, department: departments[2] },
  ];
  for (let index = 0; index < issueDefinitions.length; index += 1) {
    const spec = issueDefinitions[index];
    const list = await api("get", `/api/inventory/consumables/issues?fromDate=${DEMO_DATE}&toDate=${DEMO_DATE}&departmentId=${spec.department.id}&itemId=${spec.item.id}`);
    let issue = (list.items || []).find((row) => row.issueNumber === spec.number);
    if (!issue) issue = await api("post", "/api/inventory/consumables/issues", { issueNumber: spec.number, inventoryItemId: spec.item.id, storeId: stores[0].id, departmentId: spec.department.id, academicYearId: academicYear.id, staffName: `DEMO Staff ${index + 1}`, quantity: spec.quantity, issuedAt: DEMO_DATE, purpose: `DEMO classroom usage ${index + 1}` });
    if (index === 0 && Number(issue.returnedQuantity || 0) < 1) await api("post", `/api/inventory/consumables/issues/${issue.id}/return`, { quantity: 1, returnedAt: DEMO_DATE, note: "DEMO-RETURN-ISS-001" });
  }

  const assetDefinitions = [
    { code: "DEMO-AST-001", item: items[5], line: goodsReceipts[5].items[0], department: departments[2] },
    { code: "DEMO-AST-002", item: items[5], line: goodsReceipts[5].items[0], department: departments[2] },
    { code: "DEMO-AST-003", item: items[6], line: goodsReceipts[6].items[0], department: departments[3] },
    { code: "DEMO-AST-004", item: items[6], line: goodsReceipts[6].items[0], department: departments[3] },
  ];
  for (const spec of assetDefinitions) {
    let asset = await prisma.inventoryAsset.findFirst({ where: { schoolId: admin.schoolId, assetCode: spec.code } });
    if (!asset) asset = await api("post", "/api/inventory/assets", { assetCode: spec.code, inventoryItemId: spec.item.id, categoryId: spec.item.categoryId, currentStoreId: stores[0].id, sourceGoodsReceiptItemId: spec.line.id, serialNumber: `${spec.code}-SN`, condition: "NEW" });
    if (asset.status !== "ASSIGNED") asset = await api("patch", `/api/inventory/assets/${asset.id}`, { assignedTo: `DEMO Staff ${spec.code.slice(-3)}`, departmentId: spec.department.id, status: "ASSIGNED", note: "DEMO assigned asset" });
  }

  const dashboard = await api("get", `/api/inventory/dashboard?financialYear=${academicYear.name}`);
  const [stock, consumption, assetList, stockReport, purchaseReport, grnReport, consumptionReport, assetReport, vendorReport, alertRows] = await Promise.all([
    api("get", `/api/inventory/stock?categoryId=${categories[0].id}`),
    api("get", `/api/inventory/consumables/issues?fromDate=${DEMO_DATE}&toDate=${DEMO_DATE}`),
    api("get", "/api/inventory/assets?categoryId=" + categories[1].id),
    api("get", "/api/inventory/reports/stock?fromDate=2026-04-01&toDate=2027-03-31"),
    api("get", "/api/inventory/reports/purchase?fromDate=2026-04-01&toDate=2027-03-31"),
    api("get", "/api/inventory/reports/grn?fromDate=2026-04-01&toDate=2027-03-31"),
    api("get", `/api/inventory/reports/consumption?fromDate=${DEMO_DATE}&toDate=${DEMO_DATE}`),
    api("get", "/api/inventory/reports/asset"),
    api("get", "/api/inventory/reports/vendor"),
    api("get", `/api/inventory/stock-alerts?storeId=${stores[1].id}`),
  ]);
  const demoCounts = {
    units: units.length, categories: categories.length, stores: stores.length, departments: departments.length, vendors: vendors.length, items: items.length,
    requisitions: requisitions.length, approvedPurchaseOrders: purchaseOrders.length, postedGRNs: goodsReceipts.length,
    openingApprovals: (await api("get", "/api/inventory/stock/approvals")).items.filter((row) => row.reason?.startsWith("DEMO-OPENING-") && row.createdById === admin.id).length,
    transfers: await prisma.inventoryStockTransfer.count({ where: { schoolId: admin.schoolId, transferNumber: { startsWith: prefix } } }),
    stockReturns: await prisma.inventoryStockReturn.count({ where: { schoolId: admin.schoolId, returnNumber: { startsWith: prefix } } }),
    issues: consumption.items.filter((row) => row.issueNumber?.startsWith(prefix)).length,
    consumableReturns: await prisma.inventoryConsumableReturn.count({ where: { schoolId: admin.schoolId, createdById: admin.id, note: { startsWith: "DEMO-RETURN-ISS-" } } }),
    registeredAssets: await prisma.inventoryAsset.count({ where: { schoolId: admin.schoolId, createdById: admin.id, assetCode: { startsWith: prefix } } }),
    assignedAssets: await prisma.inventoryAsset.count({ where: { schoolId: admin.schoolId, createdById: admin.id, status: "ASSIGNED", assetCode: { startsWith: prefix } } }),
    demoLowStockItems: alertRows.items.filter((row) => items.slice(0, 5).some((item) => item.id === row.itemId)).length,
    dashboardChartRows: Object.fromEntries(["monthlyPurchases", "monthlyStockMovement", "stockByCategory", "stockByStore", "topConsumedItems", "departmentUsage", "assetStatus", "purchaseOrderStatus", "purchaseByVendor", "lowStockChart"].map((key) => [key, dashboard[key]?.length || 0])),
    reportRows: { stock: stock.rows.length, consumableIssues: consumption.items.length, assets: assetList.items.length, stockReport: stockReport.items.length, purchaseReport: purchaseReport.items.length, grnReport: grnReport.items.length, consumptionReport: consumptionReport.items.length, assetReport: assetReport.items.length, vendorReport: vendorReport.items.length },
  };
  console.log(JSON.stringify({ schoolAdmin: admin.username, schoolId: admin.schoolId, dateAppliedEverywhere: DEMO_DATE, counts: demoCounts }, null, 2));
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
