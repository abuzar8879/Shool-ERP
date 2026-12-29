import "dotenv/config";
import { prisma } from "../db.js";

// Safe by default: prints matching row counts only. Pass --execute to delete.
const username = "admin-firstschool-7660";
const codes = {
  units: ["DEMO-PCS", "DEMO-BOX", "DEMO-PKT", "DEMO-KG", "DEMO-SET"],
  categories: ["DEMO-CAT-01", "DEMO-CAT-02", "DEMO-CAT-03", "DEMO-CAT-04", "DEMO-CAT-05"],
  stores: ["DEMO-STORE-01", "DEMO-STORE-02", "DEMO-STORE-03", "DEMO-STORE-04", "DEMO-STORE-05"],
  departments: ["DEMO-DEPT-01", "DEMO-DEPT-02", "DEMO-DEPT-03", "DEMO-DEPT-04", "DEMO-DEPT-05"],
  vendors: ["DEMO-V001", "DEMO-V002", "DEMO-V003", "DEMO-V004", "DEMO-V005"],
  items: ["DEMO-ITEM-C01", "DEMO-ITEM-C02", "DEMO-ITEM-C03", "DEMO-ITEM-C04", "DEMO-ITEM-C05", "DEMO-ITEM-A01", "DEMO-ITEM-A02", "DEMO-ITEM-A03", "DEMO-ITEM-A04", "DEMO-ITEM-A05"],
  requisitions: Array.from({ length: 5 }, (_, i) => `DEMO-PR-${String(i + 1).padStart(3, "0")}`),
  orders: Array.from({ length: 5 }, (_, i) => `DEMO-PO-${String(i + 1).padStart(3, "0")}`),
  grns: Array.from({ length: 5 }, (_, i) => `DEMO-GRN-${String(i + 1).padStart(3, "0")}`),
  issues: ["DEMO-ISS-001", "DEMO-ISS-002", "DEMO-ISS-003"],
  transfers: ["DEMO-TR-001"],
  stockReturns: ["DEMO-RT-001"],
  assetCodes: ["DEMO-AST-001", "DEMO-AST-002", "DEMO-AST-003", "DEMO-AST-004"],
};

async function main() {
  const user = await prisma.portalUser.findUnique({ where: { username }, select: { id: true, username: true, schoolId: true, role: true, isActive: true } });
  if (!user?.isActive || user.role !== "SCHOOL_ADMIN" || !user.schoolId) throw new Error(`Active School Admin ${username} was not found.`);
  const schoolId = user.schoolId;
  const scopedCodes = (table) => prisma[table].findMany({ where: { schoolId, createdById: user.id, code: { in: codes[table === "inventoryUnit" ? "units" : table === "inventoryCategory" ? "categories" : table === "inventoryStore" ? "stores" : table === "department" ? "departments" : "vendors"] } }, select: { id: true } });
  const [units, categories, stores, departments, vendors, items, requisitions, orders, grns, issues, transfers, stockReturns, assets, approvals] = await Promise.all([
    scopedCodes("inventoryUnit"), scopedCodes("inventoryCategory"), scopedCodes("inventoryStore"), scopedCodes("department"), scopedCodes("vendor"),
    prisma.inventoryItem.findMany({ where: { schoolId, createdById: user.id, code: { in: codes.items } }, select: { id: true } }),
    prisma.purchaseRequisition.findMany({ where: { schoolId, createdById: user.id, requisitionNumber: { in: codes.requisitions } }, select: { id: true } }),
    prisma.purchaseOrder.findMany({ where: { schoolId, createdById: user.id, poNumber: { in: codes.orders } }, select: { id: true } }),
    prisma.goodsReceipt.findMany({ where: { schoolId, createdById: user.id, grnNumber: { in: codes.grns } }, select: { id: true } }),
    prisma.inventoryConsumableIssue.findMany({ where: { schoolId, createdById: user.id, issueNumber: { in: codes.issues } }, select: { id: true } }),
    prisma.inventoryStockTransfer.findMany({ where: { schoolId, createdById: user.id, transferNumber: { in: codes.transfers } }, select: { id: true } }),
    prisma.inventoryStockReturn.findMany({ where: { schoolId, createdById: user.id, returnNumber: { in: codes.stockReturns } }, select: { id: true } }),
    prisma.inventoryAsset.findMany({ where: { schoolId, createdById: user.id, assetCode: { in: codes.assetCodes } }, select: { id: true } }),
    prisma.inventoryStockApproval.findMany({ where: { schoolId, createdById: user.id, reason: { startsWith: "DEMO-OPENING-" } }, select: { id: true } }),
  ]);
  const ids = (rows) => rows.map((row) => row.id);
  const grnLineIds = ids(await prisma.goodsReceiptItem.findMany({ where: { schoolId, goodsReceiptId: { in: ids(grns) } }, select: { id: true } }));
  const consumableReturns = await prisma.inventoryConsumableReturn.findMany({ where: { schoolId, createdById: user.id, issueId: { in: ids(issues) }, note: { startsWith: "DEMO-RETURN-ISS-" } }, select: { id: true } });
  const refIds = [...ids(approvals), ...ids(transfers), ...ids(stockReturns), ...ids(issues), ...ids(consumableReturns)];
  const counts = { units: units.length, categories: categories.length, stores: stores.length, departments: departments.length, vendors: vendors.length, items: items.length, requisitions: requisitions.length, purchaseOrders: orders.length, grns: grns.length, issues: issues.length, consumableReturns: consumableReturns.length, stockTransfers: transfers.length, stockReturns: stockReturns.length, stockApprovals: approvals.length, assets: assets.length };
  console.log(JSON.stringify({ schoolAdmin: username, schoolId, mode: process.argv.includes("--execute") ? "EXECUTE" : "DRY RUN", matchingRows: counts }, null, 2));
  if (!process.argv.includes("--execute")) return;

  await prisma.$transaction(async (tx) => {
    await tx.inventoryStockLedger.deleteMany({ where: { schoolId, OR: [
      ...(grnLineIds.length ? [{ goodsReceiptItemId: { in: grnLineIds } }] : []),
      ...(refIds.length ? [{ referenceId: { in: refIds } }] : []),
    ] } });
    if (ids(consumableReturns).length) await tx.inventoryConsumableReturn.deleteMany({ where: { schoolId, id: { in: ids(consumableReturns) } } });
    if (ids(issues).length) await tx.inventoryConsumableIssue.deleteMany({ where: { schoolId, id: { in: ids(issues) } } });
    if (ids(assets).length) await tx.inventoryAssetHistory.deleteMany({ where: { schoolId, assetId: { in: ids(assets) } } });
    if (ids(assets).length) await tx.inventoryAsset.deleteMany({ where: { schoolId, id: { in: ids(assets) } } });
    if (ids(approvals).length) await tx.inventoryStockApproval.deleteMany({ where: { schoolId, id: { in: ids(approvals) } } });
    if (ids(transfers).length) await tx.inventoryStockTransfer.deleteMany({ where: { schoolId, id: { in: ids(transfers) } } });
    if (ids(stockReturns).length) await tx.inventoryStockReturn.deleteMany({ where: { schoolId, id: { in: ids(stockReturns) } } });
    if (ids(grns).length) await tx.goodsReceiptItem.deleteMany({ where: { schoolId, goodsReceiptId: { in: ids(grns) } } });
    if (ids(grns).length) await tx.goodsReceipt.deleteMany({ where: { schoolId, id: { in: ids(grns) } } });
    if (ids(orders).length) await tx.purchaseOrderItem.deleteMany({ where: { schoolId, purchaseOrderId: { in: ids(orders) } } });
    if (ids(orders).length) await tx.purchaseOrder.deleteMany({ where: { schoolId, id: { in: ids(orders) } } });
    if (ids(requisitions).length) await tx.purchaseRequisitionItem.deleteMany({ where: { schoolId, requisitionId: { in: ids(requisitions) } } });
    if (ids(requisitions).length) await tx.purchaseRequisition.deleteMany({ where: { schoolId, id: { in: ids(requisitions) } } });
    if (ids(items).length) await tx.inventoryItem.deleteMany({ where: { schoolId, createdById: user.id, id: { in: ids(items) } } });
    if (ids(vendors).length) await tx.vendor.deleteMany({ where: { schoolId, createdById: user.id, id: { in: ids(vendors) } } });
    if (ids(departments).length) await tx.department.deleteMany({ where: { schoolId, createdById: user.id, id: { in: ids(departments) } } });
    if (ids(stores).length) await tx.inventoryStore.deleteMany({ where: { schoolId, createdById: user.id, id: { in: ids(stores) } } });
    if (ids(categories).length) await tx.inventoryCategory.deleteMany({ where: { schoolId, createdById: user.id, id: { in: ids(categories) } } });
    if (ids(units).length) await tx.inventoryUnit.deleteMany({ where: { schoolId, createdById: user.id, id: { in: ids(units) } } });
  });
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
