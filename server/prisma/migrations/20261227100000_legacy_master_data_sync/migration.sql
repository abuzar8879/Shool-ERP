CREATE TABLE `AcademicYearClass` (
  `id` VARCHAR(30) NOT NULL,
  `schoolId` VARCHAR(30) NOT NULL,
  `academicYearId` VARCHAR(30) NOT NULL,
  `classId` VARCHAR(30) NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `AcademicYearClass_academicYearId_classId_key` (`academicYearId`, `classId`),
  INDEX `AcademicYearClass_schoolId_academicYearId_isActive_idx` (`schoolId`, `academicYearId`, `isActive`),
  INDEX `AcademicYearClass_classId_isActive_idx` (`classId`, `isActive`),
  PRIMARY KEY (`id`),
  CONSTRAINT `AcademicYearClass_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `AcademicYearClass_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `AcademicYear` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `AcademicYearClass_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `SchoolClass` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AcademicYearClassSection` (
  `id` VARCHAR(30) NOT NULL,
  `academicYearClassId` VARCHAR(30) NOT NULL,
  `sectionId` VARCHAR(30) NOT NULL,
  `seatLimit` INTEGER NOT NULL DEFAULT 0,
  `legacyEnrolledSnapshot` INTEGER NOT NULL DEFAULT 0,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `AcademicYearClassSection_academicYearClassId_sectionId_key` (`academicYearClassId`, `sectionId`),
  INDEX `AcademicYearClassSection_sectionId_isActive_idx` (`sectionId`, `isActive`),
  PRIMARY KEY (`id`),
  CONSTRAINT `AcademicYearClassSection_academicYearClassId_fkey` FOREIGN KEY (`academicYearClassId`) REFERENCES `AcademicYearClass` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `AcademicYearClassSection_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `Section` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
