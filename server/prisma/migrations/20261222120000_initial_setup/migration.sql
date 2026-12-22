-- CreateTable
CREATE TABLE `School` (
    `id` VARCHAR(30) NOT NULL,
    `slug` VARCHAR(80) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `logoPath` VARCHAR(500) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `School_slug_key`(`slug`),
    INDEX `School_isActive_idx`(`isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcademicYear` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `startsOn` DATE NOT NULL,
    `endsOn` DATE NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT false,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AcademicYear_schoolId_isActive_isArchived_idx`(`schoolId`, `isActive`, `isArchived`),
    UNIQUE INDEX `AcademicYear_schoolId_name_key`(`schoolId`, `name`),
    UNIQUE INDEX `AcademicYear_schoolId_id_key`(`schoolId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SchoolClass` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `SchoolClass_schoolId_isArchived_sortOrder_idx`(`schoolId`, `isArchived`, `sortOrder`),
    UNIQUE INDEX `SchoolClass_schoolId_name_key`(`schoolId`, `name`),
    UNIQUE INDEX `SchoolClass_schoolId_id_key`(`schoolId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Section` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `seatLimit` INTEGER NOT NULL DEFAULT 0,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Section_schoolId_classId_isArchived_idx`(`schoolId`, `classId`, `isArchived`),
    UNIQUE INDEX `Section_classId_name_key`(`classId`, `name`),
    UNIQUE INDEX `Section_schoolId_id_key`(`schoolId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AdmissionConfig` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `requiredFields` JSON NOT NULL,
    `documentTypes` JSON NOT NULL,
    `entranceExamEnabled` BOOLEAN NOT NULL DEFAULT false,
    `examMaximumScore` DECIMAL(8, 2) NULL,
    `interviewEnabled` BOOLEAN NOT NULL DEFAULT false,
    `interviewRequired` BOOLEAN NOT NULL DEFAULT false,
    `admissionFee` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AdmissionConfig_schoolId_academicYearId_classId_isActive_idx`(`schoolId`, `academicYearId`, `classId`, `isActive`),
    UNIQUE INDEX `AdmissionConfig_schoolId_academicYearId_classId_version_key`(`schoolId`, `academicYearId`, `classId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PresenterUser` (
    `id` VARCHAR(30) NOT NULL,
    `setupKey` VARCHAR(30) NOT NULL DEFAULT 'primary',
    `username` VARCHAR(100) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `PresenterUser_setupKey_key`(`setupKey`),
    UNIQUE INDEX `PresenterUser_username_key`(`username`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Guardian` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `phone` VARCHAR(40) NULL,
    `email` VARCHAR(190) NULL,
    `relationship` VARCHAR(80) NULL,
    `contactAllowed` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Guardian_schoolId_name_idx`(`schoolId`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Enquiry` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NULL,
    `applicantName` VARCHAR(160) NOT NULL,
    `guardianName` VARCHAR(160) NULL,
    `phone` VARCHAR(40) NULL,
    `source` VARCHAR(100) NULL,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,
    `applicationId` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Enquiry_applicationId_key`(`applicationId`),
    INDEX `Enquiry_schoolId_academicYearId_classId_isArchived_idx`(`schoolId`, `academicYearId`, `classId`, `isArchived`),
    INDEX `Enquiry_schoolId_applicantName_idx`(`schoolId`, `applicantName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FollowUp` (
    `id` VARCHAR(30) NOT NULL,
    `enquiryId` VARCHAR(30) NOT NULL,
    `dueAt` DATETIME(3) NOT NULL,
    `ownerLabel` VARCHAR(120) NOT NULL,
    `notes` TEXT NOT NULL,
    `outcome` VARCHAR(500) NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `FollowUp_enquiryId_dueAt_idx`(`enquiryId`, `dueAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Application` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `sectionId` VARCHAR(30) NULL,
    `reference` VARCHAR(80) NULL,
    `status` ENUM('DRAFT', 'REGISTERED', 'RETURNED', 'APPROVED', 'REJECTED', 'WAITLISTED', 'CONFIRMED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `applicantName` VARCHAR(160) NOT NULL,
    `applicantData` JSON NOT NULL,
    `guardianData` JSON NOT NULL,
    `customFieldValues` JSON NOT NULL,
    `rulesSnapshot` JSON NOT NULL,
    `registeredAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Application_schoolId_academicYearId_classId_status_idx`(`schoolId`, `academicYearId`, `classId`, `status`),
    UNIQUE INDEX `Application_schoolId_reference_key`(`schoolId`, `reference`),
    UNIQUE INDEX `Application_schoolId_id_key`(`schoolId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ApplicationGuardian` (
    `applicationId` VARCHAR(30) NOT NULL,
    `guardianId` VARCHAR(30) NOT NULL,
    `relationship` VARCHAR(80) NULL,
    `isPrimary` BOOLEAN NOT NULL DEFAULT false,
    `contactAllowed` BOOLEAN NOT NULL DEFAULT true,

    INDEX `ApplicationGuardian_guardianId_idx`(`guardianId`),
    PRIMARY KEY (`applicationId`, `guardianId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ApplicationDocument` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `typeSnapshot` VARCHAR(120) NOT NULL,
    `filePath` VARCHAR(500) NOT NULL,
    `reviewStatus` VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    `remarks` VARCHAR(1000) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ApplicationDocument_applicationId_reviewStatus_idx`(`applicationId`, `reviewStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EntranceExamSlot` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `startsAt` DATETIME(3) NOT NULL,
    `capacity` INTEGER NOT NULL,
    `maximumScore` DECIMAL(8, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EntranceExamSlot_schoolId_academicYearId_classId_startsAt_idx`(`schoolId`, `academicYearId`, `classId`, `startsAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExamResult` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `slotId` VARCHAR(30) NOT NULL,
    `score` DECIMAL(8, 2) NOT NULL,
    `remarks` VARCHAR(1000) NULL,

    UNIQUE INDEX `ExamResult_applicationId_slotId_key`(`applicationId`, `slotId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InterviewSlot` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `startsAt` DATETIME(3) NOT NULL,
    `capacity` INTEGER NOT NULL,

    INDEX `InterviewSlot_schoolId_academicYearId_classId_startsAt_idx`(`schoolId`, `academicYearId`, `classId`, `startsAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InterviewResult` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `slotId` VARCHAR(30) NOT NULL,
    `outcome` VARCHAR(80) NOT NULL,
    `remarks` VARCHAR(1000) NULL,

    UNIQUE INDEX `InterviewResult_applicationId_slotId_key`(`applicationId`, `slotId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AdmissionDecision` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `decision` ENUM('APPROVED', 'REJECTED', 'RETURNED') NOT NULL,
    `remarks` VARCHAR(1500) NOT NULL,
    `presenterId` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AdmissionDecision_applicationId_createdAt_idx`(`applicationId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `WaitlistEntry` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `resumeStatus` ENUM('REGISTERED', 'APPROVED') NOT NULL,
    `position` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `releasedAt` DATETIME(3) NULL,

    UNIQUE INDEX `WaitlistEntry_applicationId_key`(`applicationId`),
    INDEX `WaitlistEntry_position_releasedAt_idx`(`position`, `releasedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DemoPayment` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `requestKey` VARCHAR(100) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `methodLabel` VARCHAR(60) NOT NULL,
    `status` ENUM('POSTED', 'REVERSED') NOT NULL DEFAULT 'POSTED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `DemoPayment_requestKey_key`(`requestKey`),
    INDEX `DemoPayment_applicationId_status_createdAt_idx`(`applicationId`, `status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PaymentReversal` (
    `id` VARCHAR(30) NOT NULL,
    `paymentId` VARCHAR(30) NOT NULL,
    `reference` VARCHAR(80) NOT NULL,
    `reason` VARCHAR(1000) NOT NULL,
    `presenterId` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `PaymentReversal_paymentId_key`(`paymentId`),
    UNIQUE INDEX `PaymentReversal_reference_key`(`reference`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Receipt` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `paymentId` VARCHAR(30) NOT NULL,
    `number` VARCHAR(80) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `demoLabel` VARCHAR(20) NOT NULL DEFAULT 'DEMO',
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Receipt_paymentId_key`(`paymentId`),
    INDEX `Receipt_schoolId_issuedAt_idx`(`schoolId`, `issuedAt`),
    UNIQUE INDEX `Receipt_schoolId_number_key`(`schoolId`, `number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Student` (
    `id` VARCHAR(30) NOT NULL,
    `schoolId` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `admissionNo` VARCHAR(80) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Student_applicationId_key`(`applicationId`),
    UNIQUE INDEX `Student_schoolId_admissionNo_key`(`schoolId`, `admissionNo`),
    UNIQUE INDEX `Student_schoolId_id_key`(`schoolId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StudentGuardian` (
    `studentId` VARCHAR(30) NOT NULL,
    `guardianId` VARCHAR(30) NOT NULL,
    `relationship` VARCHAR(80) NULL,
    `isPrimary` BOOLEAN NOT NULL DEFAULT false,
    `contactAllowed` BOOLEAN NOT NULL DEFAULT true,

    INDEX `StudentGuardian_guardianId_idx`(`guardianId`),
    PRIMARY KEY (`studentId`, `guardianId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Enrolment` (
    `id` VARCHAR(30) NOT NULL,
    `studentId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `sectionId` VARCHAR(30) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `confirmedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `cancelledAt` DATETIME(3) NULL,
    `cancelReason` VARCHAR(1000) NULL,

    INDEX `Enrolment_academicYearId_sectionId_isActive_idx`(`academicYearId`, `sectionId`, `isActive`),
    UNIQUE INDEX `Enrolment_studentId_academicYearId_key`(`studentId`, `academicYearId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Snapshot` (
    `id` VARCHAR(30) NOT NULL,
    `status` ENUM('PREPARING', 'READY', 'FAILED') NOT NULL DEFAULT 'PREPARING',
    `databasePath` VARCHAR(500) NOT NULL,
    `filesManifest` JSON NOT NULL,
    `presenterId` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `completedAt` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AcademicYear` ADD CONSTRAINT `AcademicYear_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SchoolClass` ADD CONSTRAINT `SchoolClass_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Section` ADD CONSTRAINT `Section_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Section` ADD CONSTRAINT `Section_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `SchoolClass`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdmissionConfig` ADD CONSTRAINT `AdmissionConfig_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdmissionConfig` ADD CONSTRAINT `AdmissionConfig_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `AcademicYear`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdmissionConfig` ADD CONSTRAINT `AdmissionConfig_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `SchoolClass`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Guardian` ADD CONSTRAINT `Guardian_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Enquiry` ADD CONSTRAINT `Enquiry_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Enquiry` ADD CONSTRAINT `Enquiry_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `AcademicYear`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Enquiry` ADD CONSTRAINT `Enquiry_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `SchoolClass`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Enquiry` ADD CONSTRAINT `Enquiry_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `Application`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FollowUp` ADD CONSTRAINT `FollowUp_enquiryId_fkey` FOREIGN KEY (`enquiryId`) REFERENCES `Enquiry`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Application` ADD CONSTRAINT `Application_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Application` ADD CONSTRAINT `Application_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `AcademicYear`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Application` ADD CONSTRAINT `Application_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `SchoolClass`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Application` ADD CONSTRAINT `Application_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `Section`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ApplicationGuardian` ADD CONSTRAINT `ApplicationGuardian_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `Application`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ApplicationGuardian` ADD CONSTRAINT `ApplicationGuardian_guardianId_fkey` FOREIGN KEY (`guardianId`) REFERENCES `Guardian`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ApplicationDocument` ADD CONSTRAINT `ApplicationDocument_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `Application`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EntranceExamSlot` ADD CONSTRAINT `EntranceExamSlot_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EntranceExamSlot` ADD CONSTRAINT `EntranceExamSlot_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `AcademicYear`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EntranceExamSlot` ADD CONSTRAINT `EntranceExamSlot_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `SchoolClass`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExamResult` ADD CONSTRAINT `ExamResult_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `Application`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExamResult` ADD CONSTRAINT `ExamResult_slotId_fkey` FOREIGN KEY (`slotId`) REFERENCES `EntranceExamSlot`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InterviewSlot` ADD CONSTRAINT `InterviewSlot_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InterviewSlot` ADD CONSTRAINT `InterviewSlot_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `AcademicYear`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InterviewSlot` ADD CONSTRAINT `InterviewSlot_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `SchoolClass`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InterviewResult` ADD CONSTRAINT `InterviewResult_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `Application`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InterviewResult` ADD CONSTRAINT `InterviewResult_slotId_fkey` FOREIGN KEY (`slotId`) REFERENCES `InterviewSlot`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdmissionDecision` ADD CONSTRAINT `AdmissionDecision_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `Application`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdmissionDecision` ADD CONSTRAINT `AdmissionDecision_presenterId_fkey` FOREIGN KEY (`presenterId`) REFERENCES `PresenterUser`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WaitlistEntry` ADD CONSTRAINT `WaitlistEntry_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `Application`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DemoPayment` ADD CONSTRAINT `DemoPayment_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `Application`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PaymentReversal` ADD CONSTRAINT `PaymentReversal_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `DemoPayment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PaymentReversal` ADD CONSTRAINT `PaymentReversal_presenterId_fkey` FOREIGN KEY (`presenterId`) REFERENCES `PresenterUser`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Receipt` ADD CONSTRAINT `Receipt_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Receipt` ADD CONSTRAINT `Receipt_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `DemoPayment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Student` ADD CONSTRAINT `Student_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Student` ADD CONSTRAINT `Student_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `Application`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StudentGuardian` ADD CONSTRAINT `StudentGuardian_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StudentGuardian` ADD CONSTRAINT `StudentGuardian_guardianId_fkey` FOREIGN KEY (`guardianId`) REFERENCES `Guardian`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Enrolment` ADD CONSTRAINT `Enrolment_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Enrolment` ADD CONSTRAINT `Enrolment_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `AcademicYear`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Enrolment` ADD CONSTRAINT `Enrolment_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `Section`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Snapshot` ADD CONSTRAINT `Snapshot_presenterId_fkey` FOREIGN KEY (`presenterId`) REFERENCES `PresenterUser`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

