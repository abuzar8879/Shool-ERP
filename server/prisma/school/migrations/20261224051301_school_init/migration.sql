-- CreateTable
CREATE TABLE `schools` (
    `id` VARCHAR(30) NOT NULL,
    `schoolCode` VARCHAR(30) NOT NULL,
    `schoolName` VARCHAR(160) NOT NULL,
    `slug` VARCHAR(80) NOT NULL,
    `logoPath` VARCHAR(500) NULL,
    `boardDefault` VARCHAR(60) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `schools_schoolCode_key`(`schoolCode`),
    UNIQUE INDEX `schools_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `branches` (
    `id` VARCHAR(30) NOT NULL,
    `branchName` VARCHAR(160) NOT NULL,
    `branchCode` VARCHAR(40) NOT NULL,
    `address` VARCHAR(500) NULL,
    `isDefault` BOOLEAN NOT NULL DEFAULT false,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `branches_branchCode_key`(`branchCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `academic_years` (
    `id` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `yearName` VARCHAR(80) NOT NULL,
    `startDate` DATE NOT NULL,
    `endDate` DATE NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT false,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `academic_years_branchId_isActive_isArchived_idx`(`branchId`, `isActive`, `isArchived`),
    UNIQUE INDEX `academic_years_branchId_yearName_key`(`branchId`, `yearName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `classes` (
    `id` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `className` VARCHAR(80) NOT NULL,
    `classOrder` INTEGER NOT NULL DEFAULT 0,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `classes_branchId_isArchived_classOrder_idx`(`branchId`, `isArchived`, `classOrder`),
    UNIQUE INDEX `classes_branchId_className_key`(`branchId`, `className`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sections` (
    `id` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `sectionName` VARCHAR(80) NOT NULL,
    `defaultSeatLimit` INTEGER NOT NULL DEFAULT 0,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `sections_branchId_classId_isArchived_idx`(`branchId`, `classId`, `isArchived`),
    UNIQUE INDEX `sections_classId_sectionName_key`(`classId`, `sectionName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `section_capacities` (
    `id` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `sectionId` VARCHAR(30) NOT NULL,
    `seatLimit` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `section_capacities_academicYearId_classId_idx`(`academicYearId`, `classId`),
    UNIQUE INDEX `section_capacities_branchId_academicYearId_sectionId_key`(`branchId`, `academicYearId`, `sectionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(30) NOT NULL,
    `username` VARCHAR(100) NOT NULL,
    `fullName` VARCHAR(160) NOT NULL,
    `email` VARCHAR(190) NULL,
    `mobile` VARCHAR(20) NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `mustChangePassword` BOOLEAN NOT NULL DEFAULT true,
    `tempPasswordExpiresAt` DATETIME(3) NULL,
    `tempPasswordUsedAt` DATETIME(3) NULL,
    `credentialVersion` INTEGER NOT NULL DEFAULT 1,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_username_key`(`username`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `roles` (
    `id` VARCHAR(30) NOT NULL,
    `roleCode` VARCHAR(60) NOT NULL,
    `roleName` VARCHAR(100) NOT NULL,
    `isSystem` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `roles_roleCode_key`(`roleCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `permissions` (
    `id` VARCHAR(30) NOT NULL,
    `permissionCode` VARCHAR(100) NOT NULL,
    `moduleCode` VARCHAR(60) NOT NULL,
    `submoduleCode` VARCHAR(60) NOT NULL,
    `action` VARCHAR(30) NOT NULL,
    `scope` VARCHAR(30) NOT NULL DEFAULT 'SCHOOL',

    UNIQUE INDEX `permissions_permissionCode_key`(`permissionCode`),
    INDEX `permissions_moduleCode_action_idx`(`moduleCode`, `action`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_roles` (
    `userId` VARCHAR(30) NOT NULL,
    `roleId` VARCHAR(30) NOT NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`userId`, `roleId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `role_permissions` (
    `roleId` VARCHAR(30) NOT NULL,
    `permissionId` VARCHAR(30) NOT NULL,

    PRIMARY KEY (`roleId`, `permissionId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_branches` (
    `userId` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`userId`, `branchId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` VARCHAR(30) NOT NULL,
    `userId` VARCHAR(30) NULL,
    `action` VARCHAR(80) NOT NULL,
    `entityType` VARCHAR(60) NOT NULL,
    `entityId` VARCHAR(60) NOT NULL,
    `payloadJson` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_entityType_entityId_idx`(`entityType`, `entityId`),
    INDEX `audit_logs_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `login_throttles` (
    `keyHash` CHAR(64) NOT NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `windowStartedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `blockedUntil` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`keyHash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `school_settings` (
    `id` VARCHAR(30) NOT NULL,
    `settingKey` VARCHAR(100) NOT NULL,
    `settingValue` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `school_settings_settingKey_key`(`settingKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `school_custom_fields` (
    `id` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `entityType` ENUM('ENQUIRY', 'APPLICATION', 'STUDENT') NOT NULL,
    `fieldKey` VARCHAR(80) NOT NULL,
    `label` VARCHAR(120) NOT NULL,
    `fieldType` VARCHAR(30) NOT NULL DEFAULT 'text',
    `isRequired` BOOLEAN NOT NULL DEFAULT false,
    `optionsJson` JSON NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,

    INDEX `school_custom_fields_branchId_entityType_isArchived_idx`(`branchId`, `entityType`, `isArchived`),
    UNIQUE INDEX `school_custom_fields_branchId_entityType_fieldKey_key`(`branchId`, `entityType`, `fieldKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admission_configs` (
    `id` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `requiredFieldsJson` JSON NOT NULL,
    `documentRulesJson` JSON NOT NULL,
    `entranceExamEnabled` BOOLEAN NOT NULL DEFAULT false,
    `examMaxScore` DECIMAL(8, 2) NULL,
    `interviewEnabled` BOOLEAN NOT NULL DEFAULT false,
    `interviewRequired` BOOLEAN NOT NULL DEFAULT false,
    `formFee` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `admissionFee` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `approvalLevels` INTEGER NOT NULL DEFAULT 1,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `admission_configs_branchId_academicYearId_classId_isActive_idx`(`branchId`, `academicYearId`, `classId`, `isActive`),
    UNIQUE INDEX `admission_configs_branchId_academicYearId_classId_version_key`(`branchId`, `academicYearId`, `classId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `parents` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `mobile` VARCHAR(20) NULL,
    `email` VARCHAR(190) NULL,
    `relationship` VARCHAR(80) NULL,
    `portalUserId` VARCHAR(30) NULL,
    `contactAllowed` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `parents_name_idx`(`name`),
    INDEX `parents_mobile_idx`(`mobile`),
    INDEX `parents_portalUserId_idx`(`portalUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `student_enquiries` (
    `id` VARCHAR(30) NOT NULL,
    `enquiryNo` VARCHAR(40) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NULL,
    `studentName` VARCHAR(160) NOT NULL,
    `guardianName` VARCHAR(160) NULL,
    `mobile` VARCHAR(20) NULL,
    `source` VARCHAR(100) NULL,
    `detailsJson` JSON NULL,
    `status` ENUM('NEW', 'FOLLOW_UP_PENDING', 'INTERESTED', 'NOT_INTERESTED') NOT NULL DEFAULT 'NEW',
    `isArchived` BOOLEAN NOT NULL DEFAULT false,
    `applicationId` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `student_enquiries_enquiryNo_key`(`enquiryNo`),
    UNIQUE INDEX `student_enquiries_applicationId_key`(`applicationId`),
    INDEX `student_enquiries_branchId_academicYearId_classId_isArchived_idx`(`branchId`, `academicYearId`, `classId`, `isArchived`),
    INDEX `student_enquiries_studentName_idx`(`studentName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `enquiry_status_history` (
    `id` VARCHAR(30) NOT NULL,
    `enquiryId` VARCHAR(30) NOT NULL,
    `fromStatus` ENUM('NEW', 'FOLLOW_UP_PENDING', 'INTERESTED', 'NOT_INTERESTED') NULL,
    `toStatus` ENUM('NEW', 'FOLLOW_UP_PENDING', 'INTERESTED', 'NOT_INTERESTED') NOT NULL,
    `note` TEXT NOT NULL,
    `actorUserId` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `enquiry_status_history_enquiryId_createdAt_idx`(`enquiryId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `enquiry_follow_ups` (
    `id` VARCHAR(30) NOT NULL,
    `enquiryId` VARCHAR(30) NOT NULL,
    `dueAt` DATETIME(3) NOT NULL,
    `ownerUserId` VARCHAR(30) NULL,
    `ownerLabel` VARCHAR(120) NOT NULL,
    `notes` TEXT NOT NULL,
    `outcome` VARCHAR(500) NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `enquiry_follow_ups_enquiryId_dueAt_idx`(`enquiryId`, `dueAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admission_applications` (
    `id` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `sectionId` VARCHAR(30) NULL,
    `applicationNo` VARCHAR(80) NULL,
    `registrationRequestKey` VARCHAR(100) NULL,
    `status` ENUM('DRAFT', 'REGISTERED', 'RETURNED', 'APPROVED', 'REJECTED', 'WAITLISTED', 'CONFIRMED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `studentName` VARCHAR(160) NOT NULL,
    `applicantDataJson` JSON NOT NULL,
    `customFieldValuesJson` JSON NOT NULL,
    `rulesSnapshotJson` JSON NOT NULL,
    `registeredAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `admission_applications_applicationNo_key`(`applicationNo`),
    UNIQUE INDEX `admission_applications_registrationRequestKey_key`(`registrationRequestKey`),
    INDEX `admission_applications_branchId_academicYearId_classId_statu_idx`(`branchId`, `academicYearId`, `classId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `application_status_histories` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `fromStatus` ENUM('DRAFT', 'REGISTERED', 'RETURNED', 'APPROVED', 'REJECTED', 'WAITLISTED', 'CONFIRMED', 'CANCELLED') NULL,
    `toStatus` ENUM('DRAFT', 'REGISTERED', 'RETURNED', 'APPROVED', 'REJECTED', 'WAITLISTED', 'CONFIRMED', 'CANCELLED') NOT NULL,
    `note` VARCHAR(1000) NULL,
    `actorUserId` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `application_status_histories_applicationId_createdAt_idx`(`applicationId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `application_parents` (
    `applicationId` VARCHAR(30) NOT NULL,
    `parentId` VARCHAR(30) NOT NULL,
    `relationship` VARCHAR(80) NULL,
    `isPrimary` BOOLEAN NOT NULL DEFAULT false,
    `contactAllowed` BOOLEAN NOT NULL DEFAULT true,

    INDEX `application_parents_parentId_idx`(`parentId`),
    PRIMARY KEY (`applicationId`, `parentId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `student_documents` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `studentId` VARCHAR(30) NULL,
    `documentType` VARCHAR(120) NOT NULL,
    `filePath` VARCHAR(500) NOT NULL,
    `reviewStatus` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `remarks` VARCHAR(1000) NULL,
    `reviewedByUserId` VARCHAR(30) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `student_documents_applicationId_reviewStatus_idx`(`applicationId`, `reviewStatus`),
    INDEX `student_documents_studentId_idx`(`studentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `entrance_exam_slots` (
    `id` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `startsAt` DATETIME(3) NOT NULL,
    `capacity` INTEGER NOT NULL,
    `maxScore` DECIMAL(8, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `entrance_exam_slots_branchId_academicYearId_classId_startsAt_idx`(`branchId`, `academicYearId`, `classId`, `startsAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `exam_results` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `slotId` VARCHAR(30) NOT NULL,
    `score` DECIMAL(8, 2) NOT NULL,
    `remarks` VARCHAR(1000) NULL,

    UNIQUE INDEX `exam_results_applicationId_slotId_key`(`applicationId`, `slotId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `interview_slots` (
    `id` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `startsAt` DATETIME(3) NOT NULL,
    `capacity` INTEGER NOT NULL,

    INDEX `interview_slots_branchId_academicYearId_classId_startsAt_idx`(`branchId`, `academicYearId`, `classId`, `startsAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `interview_results` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `slotId` VARCHAR(30) NOT NULL,
    `outcome` VARCHAR(80) NOT NULL,
    `remarks` VARCHAR(1000) NULL,

    UNIQUE INDEX `interview_results_applicationId_slotId_key`(`applicationId`, `slotId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admission_approvals` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `level` INTEGER NOT NULL DEFAULT 1,
    `decision` ENUM('APPROVED', 'REJECTED', 'RETURNED') NOT NULL,
    `remarks` VARCHAR(1500) NOT NULL,
    `decidedByUserId` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `admission_approvals_applicationId_level_createdAt_idx`(`applicationId`, `level`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `waitlist_entries` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `resumeStatus` ENUM('REGISTERED', 'APPROVED') NOT NULL,
    `position` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `releasedAt` DATETIME(3) NULL,

    UNIQUE INDEX `waitlist_entries_applicationId_key`(`applicationId`),
    INDEX `waitlist_entries_position_releasedAt_idx`(`position`, `releasedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fee_payments` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `studentId` VARCHAR(30) NULL,
    `requestKey` VARCHAR(100) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `methodLabel` VARCHAR(60) NOT NULL,
    `purpose` ENUM('APPLICATION_FORM_FEE', 'ADMISSION_FEE') NOT NULL DEFAULT 'ADMISSION_FEE',
    `status` ENUM('POSTED', 'REVERSED') NOT NULL DEFAULT 'POSTED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `fee_payments_requestKey_key`(`requestKey`),
    INDEX `fee_payments_applicationId_status_createdAt_idx`(`applicationId`, `status`, `createdAt`),
    INDEX `fee_payments_studentId_idx`(`studentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fee_receipts` (
    `id` VARCHAR(30) NOT NULL,
    `paymentId` VARCHAR(30) NOT NULL,
    `receiptNo` VARCHAR(80) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `demoLabel` VARCHAR(20) NOT NULL DEFAULT 'DEMO',
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `fee_receipts_paymentId_key`(`paymentId`),
    UNIQUE INDEX `fee_receipts_receiptNo_key`(`receiptNo`),
    INDEX `fee_receipts_issuedAt_idx`(`issuedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_reversals` (
    `id` VARCHAR(30) NOT NULL,
    `paymentId` VARCHAR(30) NOT NULL,
    `reference` VARCHAR(80) NOT NULL,
    `reason` VARCHAR(1000) NOT NULL,
    `reversedByUserId` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `payment_reversals_paymentId_key`(`paymentId`),
    UNIQUE INDEX `payment_reversals_reference_key`(`reference`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `students` (
    `id` VARCHAR(30) NOT NULL,
    `applicationId` VARCHAR(30) NOT NULL,
    `admissionNo` VARCHAR(80) NOT NULL,
    `studentName` VARCHAR(160) NOT NULL,
    `dob` DATE NULL,
    `gender` VARCHAR(20) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `students_applicationId_key`(`applicationId`),
    UNIQUE INDEX `students_admissionNo_key`(`admissionNo`),
    INDEX `students_studentName_idx`(`studentName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `student_parents` (
    `studentId` VARCHAR(30) NOT NULL,
    `parentId` VARCHAR(30) NOT NULL,
    `relationship` VARCHAR(80) NULL,
    `isPrimary` BOOLEAN NOT NULL DEFAULT false,
    `contactAllowed` BOOLEAN NOT NULL DEFAULT true,

    INDEX `student_parents_parentId_idx`(`parentId`),
    PRIMARY KEY (`studentId`, `parentId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `student_enrolments` (
    `id` VARCHAR(30) NOT NULL,
    `studentId` VARCHAR(30) NOT NULL,
    `branchId` VARCHAR(30) NOT NULL,
    `academicYearId` VARCHAR(30) NOT NULL,
    `classId` VARCHAR(30) NOT NULL,
    `sectionId` VARCHAR(30) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `confirmedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `cancelledAt` DATETIME(3) NULL,
    `cancelReason` VARCHAR(1000) NULL,

    INDEX `student_enrolments_branchId_academicYearId_sectionId_isActiv_idx`(`branchId`, `academicYearId`, `sectionId`, `isActive`),
    UNIQUE INDEX `student_enrolments_studentId_academicYearId_key`(`studentId`, `academicYearId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `academic_years` ADD CONSTRAINT `academic_years_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `classes` ADD CONSTRAINT `classes_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sections` ADD CONSTRAINT `sections_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sections` ADD CONSTRAINT `sections_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `section_capacities` ADD CONSTRAINT `section_capacities_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `section_capacities` ADD CONSTRAINT `section_capacities_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `section_capacities` ADD CONSTRAINT `section_capacities_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `section_capacities` ADD CONSTRAINT `section_capacities_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `sections`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_permissionId_fkey` FOREIGN KEY (`permissionId`) REFERENCES `permissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_branches` ADD CONSTRAINT `user_branches_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_branches` ADD CONSTRAINT `user_branches_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `school_custom_fields` ADD CONSTRAINT `school_custom_fields_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admission_configs` ADD CONSTRAINT `admission_configs_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admission_configs` ADD CONSTRAINT `admission_configs_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admission_configs` ADD CONSTRAINT `admission_configs_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `parents` ADD CONSTRAINT `parents_portalUserId_fkey` FOREIGN KEY (`portalUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_enquiries` ADD CONSTRAINT `student_enquiries_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_enquiries` ADD CONSTRAINT `student_enquiries_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_enquiries` ADD CONSTRAINT `student_enquiries_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_enquiries` ADD CONSTRAINT `student_enquiries_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `admission_applications`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_status_history` ADD CONSTRAINT `enquiry_status_history_enquiryId_fkey` FOREIGN KEY (`enquiryId`) REFERENCES `student_enquiries`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_status_history` ADD CONSTRAINT `enquiry_status_history_actorUserId_fkey` FOREIGN KEY (`actorUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_follow_ups` ADD CONSTRAINT `enquiry_follow_ups_enquiryId_fkey` FOREIGN KEY (`enquiryId`) REFERENCES `student_enquiries`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_follow_ups` ADD CONSTRAINT `enquiry_follow_ups_ownerUserId_fkey` FOREIGN KEY (`ownerUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admission_applications` ADD CONSTRAINT `admission_applications_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admission_applications` ADD CONSTRAINT `admission_applications_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admission_applications` ADD CONSTRAINT `admission_applications_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admission_applications` ADD CONSTRAINT `admission_applications_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `sections`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `application_status_histories` ADD CONSTRAINT `application_status_histories_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `admission_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `application_status_histories` ADD CONSTRAINT `application_status_histories_actorUserId_fkey` FOREIGN KEY (`actorUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `application_parents` ADD CONSTRAINT `application_parents_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `admission_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `application_parents` ADD CONSTRAINT `application_parents_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_documents` ADD CONSTRAINT `student_documents_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `admission_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_documents` ADD CONSTRAINT `student_documents_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_documents` ADD CONSTRAINT `student_documents_reviewedByUserId_fkey` FOREIGN KEY (`reviewedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `entrance_exam_slots` ADD CONSTRAINT `entrance_exam_slots_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `entrance_exam_slots` ADD CONSTRAINT `entrance_exam_slots_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `entrance_exam_slots` ADD CONSTRAINT `entrance_exam_slots_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_results` ADD CONSTRAINT `exam_results_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `admission_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exam_results` ADD CONSTRAINT `exam_results_slotId_fkey` FOREIGN KEY (`slotId`) REFERENCES `entrance_exam_slots`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_slots` ADD CONSTRAINT `interview_slots_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_slots` ADD CONSTRAINT `interview_slots_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_slots` ADD CONSTRAINT `interview_slots_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_results` ADD CONSTRAINT `interview_results_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `admission_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_results` ADD CONSTRAINT `interview_results_slotId_fkey` FOREIGN KEY (`slotId`) REFERENCES `interview_slots`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admission_approvals` ADD CONSTRAINT `admission_approvals_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `admission_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admission_approvals` ADD CONSTRAINT `admission_approvals_decidedByUserId_fkey` FOREIGN KEY (`decidedByUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `waitlist_entries` ADD CONSTRAINT `waitlist_entries_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `admission_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fee_payments` ADD CONSTRAINT `fee_payments_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `admission_applications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fee_payments` ADD CONSTRAINT `fee_payments_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fee_receipts` ADD CONSTRAINT `fee_receipts_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `fee_payments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_reversals` ADD CONSTRAINT `payment_reversals_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `fee_payments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_reversals` ADD CONSTRAINT `payment_reversals_reversedByUserId_fkey` FOREIGN KEY (`reversedByUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `students` ADD CONSTRAINT `students_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `admission_applications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_parents` ADD CONSTRAINT `student_parents_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_parents` ADD CONSTRAINT `student_parents_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_enrolments` ADD CONSTRAINT `student_enrolments_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_enrolments` ADD CONSTRAINT `student_enrolments_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_enrolments` ADD CONSTRAINT `student_enrolments_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_enrolments` ADD CONSTRAINT `student_enrolments_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `classes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_enrolments` ADD CONSTRAINT `student_enrolments_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `sections`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
