-- AlterTable
ALTER TABLE `admissionconfig` ADD COLUMN `formFee` DECIMAL(12, 2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `application` ADD COLUMN `registrationRequestKey` VARCHAR(100) NULL;

-- AlterTable
ALTER TABLE `demopayment` ADD COLUMN `purpose` ENUM('APPLICATION_FORM_FEE', 'ADMISSION_FEE') NOT NULL DEFAULT 'ADMISSION_FEE';

-- AlterTable
ALTER TABLE `presenteruser` ADD COLUMN `credentialVersion` INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN `mustChangePassword` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `role` ENUM('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PARENT_STUDENT') NOT NULL DEFAULT 'SUPER_ADMIN',
    ADD COLUMN `schoolId` VARCHAR(30) NULL,
    MODIFY `setupKey` VARCHAR(30) NULL;

-- CreateTable
CREATE TABLE `ParentGuardianAccess` (
    `parentUserId` VARCHAR(30) NOT NULL,
    `guardianId` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ParentGuardianAccess_guardianId_idx`(`guardianId`),
    PRIMARY KEY (`parentUserId`, `guardianId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LoginThrottle` (
    `keyHash` CHAR(64) NOT NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `windowStartedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `blockedUntil` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`keyHash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Application_registrationRequestKey_key` ON `Application`(`registrationRequestKey`);

-- CreateIndex
CREATE INDEX `PresenterUser_schoolId_role_idx` ON `PresenterUser`(`schoolId`, `role`);

-- AddForeignKey
ALTER TABLE `PresenterUser` ADD CONSTRAINT `PresenterUser_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ParentGuardianAccess` ADD CONSTRAINT `ParentGuardianAccess_parentUserId_fkey` FOREIGN KEY (`parentUserId`) REFERENCES `PresenterUser`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ParentGuardianAccess` ADD CONSTRAINT `ParentGuardianAccess_guardianId_fkey` FOREIGN KEY (`guardianId`) REFERENCES `Guardian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
