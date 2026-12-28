ALTER TABLE `StudentFeeInstallment`
  ADD COLUMN `paidAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN `paidAt` DATETIME(3) NULL;

CREATE TABLE `fees_receipt` (
  `id` VARCHAR(30) NOT NULL,
  `schoolId` VARCHAR(30) NOT NULL,
  `assignmentId` VARCHAR(30) NOT NULL,
  `applicationId` VARCHAR(30) NOT NULL,
  `studentId` VARCHAR(30) NOT NULL,
  `receiptNumber` VARCHAR(80) NOT NULL,
  `requestKey` VARCHAR(100) NOT NULL,
  `amount` DECIMAL(12, 2) NOT NULL,
  `paymentMode` ENUM('CASH', 'CHEQUE', 'DD', 'ONLINE_QR_DEMO') NOT NULL,
  `status` ENUM('PENDING', 'SUCCESS', 'FAILED') NOT NULL DEFAULT 'PENDING',
  `paymentData` JSON NOT NULL,
  `isDemo` BOOLEAN NOT NULL DEFAULT false,
  `createdById` VARCHAR(30) NOT NULL,
  `resolvedById` VARCHAR(30) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `resolvedAt` DATETIME(3) NULL,
  UNIQUE INDEX `fees_receipt_requestKey_key` (`requestKey`),
  UNIQUE INDEX `fees_receipt_schoolId_receiptNumber_key` (`schoolId`, `receiptNumber`),
  INDEX `fees_receipt_schoolId_assignmentId_status_createdAt_idx` (`schoolId`, `assignmentId`, `status`, `createdAt`),
  INDEX `fees_receipt_applicationId_status_idx` (`applicationId`, `status`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fees_receipt_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_assignmentId_fkey` FOREIGN KEY (`assignmentId`) REFERENCES `StudentFeeAssignment` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `Application` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `PresenterUser` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_resolvedById_fkey` FOREIGN KEY (`resolvedById`) REFERENCES `PresenterUser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `fees_receipt_details` (
  `id` VARCHAR(30) NOT NULL,
  `feeReceiptId` VARCHAR(30) NOT NULL,
  `feeHeadId` VARCHAR(30) NOT NULL,
  `installmentId` VARCHAR(30) NULL,
  `feeHeadNameSnapshot` VARCHAR(120) NOT NULL,
  `amount` DECIMAL(12, 2) NOT NULL,
  INDEX `fees_receipt_details_feeReceiptId_idx` (`feeReceiptId`),
  INDEX `fees_receipt_details_feeHeadId_idx` (`feeHeadId`),
  INDEX `fees_receipt_details_installmentId_idx` (`installmentId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fees_receipt_details_feeReceiptId_fkey` FOREIGN KEY (`feeReceiptId`) REFERENCES `fees_receipt` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_details_feeHeadId_fkey` FOREIGN KEY (`feeHeadId`) REFERENCES `FeeHead` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_details_installmentId_fkey` FOREIGN KEY (`installmentId`) REFERENCES `StudentFeeInstallment` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
