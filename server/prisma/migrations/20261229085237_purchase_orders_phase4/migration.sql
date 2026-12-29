-- CreateTable
CREATE TABLE `PurchaseOrder` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `poNumber` VARCHAR(40) NOT NULL,
    `requisitionId` VARCHAR(30) NOT NULL,
    `vendorId` VARCHAR(30) NOT NULL,
    `deliveryStoreId` VARCHAR(30) NOT NULL,
    `orderDate` DATE NOT NULL,
    `expectedDeliveryDate` DATE NOT NULL,
    `terms` TEXT NULL,
    `remarks` TEXT NULL,
    `subtotal` DECIMAL(14, 2) NOT NULL,
    `taxTotal` DECIMAL(14, 2) NOT NULL,
    `grandTotal` DECIMAL(14, 2) NOT NULL,
    `status` ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `createdById` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedById` VARCHAR(30) NULL,
    `updatedAt` DATETIME(3) NOT NULL,
    `submittedById` VARCHAR(30) NULL,
    `submittedAt` DATETIME(3) NULL,
    `approvedById` VARCHAR(30) NULL,
    `approvedAt` DATETIME(3) NULL,
    `rejectedById` VARCHAR(30) NULL,
    `rejectedAt` DATETIME(3) NULL,
    `rejectionReason` TEXT NULL,
    `cancelledById` VARCHAR(30) NULL,
    `cancelledAt` DATETIME(3) NULL,
    `cancellationReason` TEXT NULL,

    INDEX `PurchaseOrder_schoolId_orderDate_status_idx`(`schoolId`, `orderDate`, `status`),
    INDEX `PurchaseOrder_schoolId_vendorId_status_idx`(`schoolId`, `vendorId`, `status`),
    INDEX `PurchaseOrder_schoolId_requisitionId_status_idx`(`schoolId`, `requisitionId`, `status`),
    UNIQUE INDEX `PurchaseOrder_schoolId_poNumber_key`(`schoolId`, `poNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PurchaseOrderItem` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `purchaseOrderId` VARCHAR(30) NOT NULL,
    `requisitionItemId` VARCHAR(30) NOT NULL,
    `itemNameSnapshot` VARCHAR(160) NOT NULL,
    `itemCodeSnapshot` VARCHAR(40) NOT NULL,
    `unitNameSnapshot` VARCHAR(80) NOT NULL,
    `unitCodeSnapshot` VARCHAR(20) NOT NULL,
    `quantity` DECIMAL(12, 3) NOT NULL,
    `rate` DECIMAL(12, 2) NOT NULL,
    `taxPercent` DECIMAL(5, 2) NOT NULL,
    `subtotal` DECIMAL(14, 2) NOT NULL,
    `taxAmount` DECIMAL(14, 2) NOT NULL,
    `lineTotal` DECIMAL(14, 2) NOT NULL,

    INDEX `PurchaseOrderItem_schoolId_requisitionItemId_idx`(`schoolId`, `requisitionItemId`),
    UNIQUE INDEX `PurchaseOrderItem_purchaseOrderId_requisitionItemId_key`(`purchaseOrderId`, `requisitionItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey

-- AddForeignKey

-- AddForeignKey

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `PresenterUser`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `PresenterUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_submittedById_fkey` FOREIGN KEY (`submittedById`) REFERENCES `PresenterUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_approvedById_fkey` FOREIGN KEY (`approvedById`) REFERENCES `PresenterUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_rejectedById_fkey` FOREIGN KEY (`rejectedById`) REFERENCES `PresenterUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_cancelledById_fkey` FOREIGN KEY (`cancelledById`) REFERENCES `PresenterUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrderItem` ADD CONSTRAINT `PurchaseOrderItem_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrderItem` ADD CONSTRAINT `PurchaseOrderItem_purchaseOrderId_fkey` FOREIGN KEY (`purchaseOrderId`) REFERENCES `PurchaseOrder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
