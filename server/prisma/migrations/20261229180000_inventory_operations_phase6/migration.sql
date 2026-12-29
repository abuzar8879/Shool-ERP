-- AlterTable
ALTER TABLE `inventorystockledger` ADD COLUMN `direction` ENUM('IN', 'OUT') NOT NULL DEFAULT 'IN',
    ADD COLUMN `movementType` ENUM('GRN_INWARD', 'OPENING', 'TRANSFER_IN', 'TRANSFER_OUT', 'STOCK_RETURN', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT', 'CONSUMABLE_ISSUE', 'CONSUMABLE_RETURN') NOT NULL DEFAULT 'GRN_INWARD',
    ADD COLUMN `note` TEXT NULL,
    ADD COLUMN `openingKey` VARCHAR(100) NULL,
    ADD COLUMN `referenceId` VARCHAR(30) NULL,
    ADD COLUMN `unitCost` DECIMAL(12, 2) NULL,
    MODIFY `goodsReceiptItemId` VARCHAR(30) NULL;

-- CreateTable
CREATE TABLE `InventoryStockApproval` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `requestType` ENUM('OPENING', 'ADJUSTMENT') NOT NULL,
    `inventoryItemId` VARCHAR(30) NOT NULL,
    `storeId` VARCHAR(30) NOT NULL,
    `direction` ENUM('IN', 'OUT') NOT NULL,
    `quantity` DECIMAL(12, 3) NOT NULL,
    `reason` TEXT NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `createdById` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reviewedById` VARCHAR(30) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `reviewNote` TEXT NULL,

    INDEX `InventoryStockApproval_schoolId_status_createdAt_idx`(`schoolId`, `status`, `createdAt`),
    INDEX `InventoryStockApproval_schoolId_inventoryItemId_storeId_idx`(`schoolId`, `inventoryItemId`, `storeId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryStockTransfer` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `transferNumber` VARCHAR(40) NOT NULL,
    `inventoryItemId` VARCHAR(30) NOT NULL,
    `fromStoreId` VARCHAR(30) NOT NULL,
    `toStoreId` VARCHAR(30) NOT NULL,
    `quantity` DECIMAL(12, 3) NOT NULL,
    `transferDate` DATE NOT NULL,
    `reason` TEXT NOT NULL,
    `createdById` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `InventoryStockTransfer_schoolId_transferDate_idx`(`schoolId`, `transferDate`),
    UNIQUE INDEX `InventoryStockTransfer_schoolId_transferNumber_key`(`schoolId`, `transferNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryStockReturn` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `returnNumber` VARCHAR(40) NOT NULL,
    `inventoryItemId` VARCHAR(30) NOT NULL,
    `storeId` VARCHAR(30) NOT NULL,
    `quantity` DECIMAL(12, 3) NOT NULL,
    `returnDate` DATE NOT NULL,
    `reason` TEXT NOT NULL,
    `createdById` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `InventoryStockReturn_schoolId_returnDate_storeId_idx`(`schoolId`, `returnDate`, `storeId`),
    UNIQUE INDEX `InventoryStockReturn_schoolId_returnNumber_key`(`schoolId`, `returnNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryConsumableIssue` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `issueNumber` VARCHAR(40) NOT NULL,
    `inventoryItemId` VARCHAR(30) NOT NULL,
    `storeId` VARCHAR(30) NOT NULL,
    `departmentId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `staffName` VARCHAR(160) NULL,
    `quantity` DECIMAL(12, 3) NOT NULL,
    `issuedAt` DATE NOT NULL,
    `purpose` TEXT NOT NULL,
    `createdById` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `InventoryConsumableIssue_schoolId_issuedAt_departmentId_idx`(`schoolId`, `issuedAt`, `departmentId`),
    INDEX `InventoryConsumableIssue_schoolId_inventoryItemId_storeId_idx`(`schoolId`, `inventoryItemId`, `storeId`),
    UNIQUE INDEX `InventoryConsumableIssue_schoolId_issueNumber_key`(`schoolId`, `issueNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryConsumableReturn` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `issueId` VARCHAR(30) NOT NULL,
    `quantity` DECIMAL(12, 3) NOT NULL,
    `returnedAt` DATE NOT NULL,
    `note` TEXT NULL,
    `createdById` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `InventoryConsumableReturn_schoolId_issueId_returnedAt_idx`(`schoolId`, `issueId`, `returnedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryAsset` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `assetCode` VARCHAR(50) NOT NULL,
    `inventoryItemId` VARCHAR(30) NOT NULL,
    `categoryId` VARCHAR(30) NOT NULL,
    `currentStoreId` VARCHAR(30) NOT NULL,
    `sourceGoodsReceiptItemId` VARCHAR(30) NULL,
    `serialNumber` VARCHAR(100) NULL,
    `assignedTo` VARCHAR(160) NULL,
    `departmentId` VARCHAR(30) NULL,
    `condition` ENUM('NEW', 'GOOD', 'FAIR', 'DAMAGED', 'UNDER_REPAIR') NOT NULL DEFAULT 'NEW',
    `status` ENUM('IN_STORE', 'ASSIGNED', 'UNDER_REPAIR', 'DISPOSED') NOT NULL DEFAULT 'IN_STORE',
    `createdById` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedById` VARCHAR(30) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `InventoryAsset_schoolId_categoryId_currentStoreId_status_idx`(`schoolId`, `categoryId`, `currentStoreId`, `status`),
    UNIQUE INDEX `InventoryAsset_schoolId_assetCode_key`(`schoolId`, `assetCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryAssetHistory` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `assetId` VARCHAR(30) NOT NULL,
    `action` VARCHAR(40) NOT NULL,
    `storeId` VARCHAR(30) NULL,
    `assignedTo` VARCHAR(160) NULL,
    `departmentId` VARCHAR(30) NULL,
    `condition` ENUM('NEW', 'GOOD', 'FAIR', 'DAMAGED', 'UNDER_REPAIR') NULL,
    `status` ENUM('IN_STORE', 'ASSIGNED', 'UNDER_REPAIR', 'DISPOSED') NULL,
    `note` TEXT NULL,
    `createdById` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `InventoryAssetHistory_schoolId_assetId_createdAt_idx`(`schoolId`, `assetId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `InventoryStockLedger_openingKey_key` ON `InventoryStockLedger`(`openingKey`);
