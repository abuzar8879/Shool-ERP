UPDATE `FeeHead` SET `name` = UPPER(`name`);

ALTER TABLE `fees_receipt`
  ADD COLUMN `lateFeeAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0;

CREATE TABLE `LateFeeSetup` (
  `id` VARCHAR(30) NOT NULL,
  `schoolId` VARCHAR(30) NOT NULL,
  `academicYearId` VARCHAR(30) NOT NULL,
  `classId` VARCHAR(30) NOT NULL,
  `amount` DECIMAL(12, 2) NOT NULL,
  `applicableFrom` DATE NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `activeKey` VARCHAR(6) NULL,
  `createdById` VARCHAR(30) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedById` VARCHAR(30) NULL,
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `LateFeeSetup_schoolId_academicYearId_classId_activeKey_key` (`schoolId`, `academicYearId`, `classId`, `activeKey`),
  INDEX `LateFeeSetup_schoolId_academicYearId_classId_isActive_idx` (`schoolId`, `academicYearId`, `classId`, `isActive`),
  CONSTRAINT `LateFeeSetup_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `LateFeeSetup_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `AcademicYear` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `LateFeeSetup_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `SchoolClass` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `LateFeeSetup_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `PresenterUser` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `LateFeeSetup_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `PresenterUser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
