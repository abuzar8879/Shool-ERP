CREATE TABLE `FeeStructure` (
  `id` VARCHAR(30) NOT NULL,
  `schoolId` VARCHAR(30) NOT NULL,
  `academicYearId` VARCHAR(30) NOT NULL,
  `classId` VARCHAR(30) NOT NULL,
  `versionNumber` INTEGER NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `activeKey` VARCHAR(6) NULL,
  `totalAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `createdById` VARCHAR(30) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedById` VARCHAR(30) NULL,
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `FeeStructure_schoolId_academicYearId_classId_versionNumber_key` (`schoolId`, `academicYearId`, `classId`, `versionNumber`),
  UNIQUE INDEX `FeeStructure_schoolId_academicYearId_classId_activeKey_key` (`schoolId`, `academicYearId`, `classId`, `activeKey`),
  INDEX `FeeStructure_schoolId_academicYearId_classId_isActive_idx` (`schoolId`, `academicYearId`, `classId`, `isActive`),
  INDEX `FeeStructure_createdById_idx` (`createdById`),
  INDEX `FeeStructure_updatedById_idx` (`updatedById`),
  PRIMARY KEY (`id`),
  CONSTRAINT `FeeStructure_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `FeeStructure_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `AcademicYear` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `FeeStructure_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `SchoolClass` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `FeeStructure_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `PresenterUser` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `FeeStructure_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `PresenterUser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `FeeStructureDetail` (
  `id` VARCHAR(30) NOT NULL,
  `feeStructureId` VARCHAR(30) NOT NULL,
  `feeHeadId` VARCHAR(30) NOT NULL,
  `amount` DECIMAL(12, 2) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `FeeStructureDetail_feeStructureId_feeHeadId_key` (`feeStructureId`, `feeHeadId`),
  INDEX `FeeStructureDetail_feeHeadId_idx` (`feeHeadId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `FeeStructureDetail_feeStructureId_fkey` FOREIGN KEY (`feeStructureId`) REFERENCES `FeeStructure` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `FeeStructureDetail_feeHeadId_fkey` FOREIGN KEY (`feeHeadId`) REFERENCES `FeeHead` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
