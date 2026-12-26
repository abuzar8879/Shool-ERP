CREATE TABLE `FeeHead` (
  `id` VARCHAR(30) NOT NULL,
  `schoolId` VARCHAR(30) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `code` VARCHAR(30) NOT NULL,
  `description` TEXT NULL,
  `defaultAmount` DECIMAL(12, 2) NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdById` VARCHAR(30) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedById` VARCHAR(30) NULL,
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `FeeHead_schoolId_code_key` (`schoolId`, `code`),
  INDEX `FeeHead_schoolId_isActive_name_idx` (`schoolId`, `isActive`, `name`),
  INDEX `FeeHead_createdById_idx` (`createdById`),
  INDEX `FeeHead_updatedById_idx` (`updatedById`),
  PRIMARY KEY (`id`),
  CONSTRAINT `FeeHead_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `FeeHead_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `PresenterUser` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `FeeHead_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `PresenterUser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
