-- Purchase Order tables were created before their inventory prerequisites in the historical migration order.
-- Add each foreign key after the referenced tables exist, and leave existing databases unchanged.

SET @inventory_fk_sql = IF(
  (SELECT COUNT(*) FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'PurchaseOrder' AND CONSTRAINT_NAME = 'PurchaseOrder_requisitionId_fkey') = 0,
  'ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_requisitionId_fkey` FOREIGN KEY (`requisitionId`) REFERENCES `PurchaseRequisition`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE',
  'SELECT 1'
);
PREPARE inventory_fk_stmt FROM @inventory_fk_sql;
EXECUTE inventory_fk_stmt;
DEALLOCATE PREPARE inventory_fk_stmt;

SET @inventory_fk_sql = IF(
  (SELECT COUNT(*) FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'PurchaseOrder' AND CONSTRAINT_NAME = 'PurchaseOrder_vendorId_fkey') = 0,
  'ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_vendorId_fkey` FOREIGN KEY (`vendorId`) REFERENCES `Vendor`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE',
  'SELECT 1'
);
PREPARE inventory_fk_stmt FROM @inventory_fk_sql;
EXECUTE inventory_fk_stmt;
DEALLOCATE PREPARE inventory_fk_stmt;

SET @inventory_fk_sql = IF(
  (SELECT COUNT(*) FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'PurchaseOrder' AND CONSTRAINT_NAME = 'PurchaseOrder_deliveryStoreId_fkey') = 0,
  'ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_deliveryStoreId_fkey` FOREIGN KEY (`deliveryStoreId`) REFERENCES `InventoryStore`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE',
  'SELECT 1'
);
PREPARE inventory_fk_stmt FROM @inventory_fk_sql;
EXECUTE inventory_fk_stmt;
DEALLOCATE PREPARE inventory_fk_stmt;

SET @inventory_fk_sql = IF(
  (SELECT COUNT(*) FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'PurchaseOrderItem' AND CONSTRAINT_NAME = 'PurchaseOrderItem_requisitionItemId_fkey') = 0,
  'ALTER TABLE `PurchaseOrderItem` ADD CONSTRAINT `PurchaseOrderItem_requisitionItemId_fkey` FOREIGN KEY (`requisitionItemId`) REFERENCES `PurchaseRequisitionItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE',
  'SELECT 1'
);
PREPARE inventory_fk_stmt FROM @inventory_fk_sql;
EXECUTE inventory_fk_stmt;
DEALLOCATE PREPARE inventory_fk_stmt;
