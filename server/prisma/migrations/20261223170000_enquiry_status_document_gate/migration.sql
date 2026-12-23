-- Preserve existing enquiry/application links. Historical linked enquiries are
-- treated as interested so the new gate does not orphan any existing application.
ALTER TABLE `Enquiry`
  ADD COLUMN `status` ENUM('NEW', 'FOLLOW_UP_PENDING', 'INTERESTED', 'NOT_INTERESTED') NOT NULL DEFAULT 'NEW';

UPDATE `Enquiry` SET `status` = 'INTERESTED' WHERE `applicationId` IS NOT NULL;

CREATE TABLE `EnquiryStatusHistory` (
  `id` VARCHAR(30) NOT NULL,
  `enquiryId` VARCHAR(30) NOT NULL,
  `fromStatus` ENUM('NEW', 'FOLLOW_UP_PENDING', 'INTERESTED', 'NOT_INTERESTED') NULL,
  `toStatus` ENUM('NEW', 'FOLLOW_UP_PENDING', 'INTERESTED', 'NOT_INTERESTED') NOT NULL,
  `note` TEXT NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `EnquiryStatusHistory_enquiryId_createdAt_idx`(`enquiryId`, `createdAt`),
  PRIMARY KEY (`id`),
  CONSTRAINT `EnquiryStatusHistory_enquiryId_fkey` FOREIGN KEY (`enquiryId`) REFERENCES `Enquiry`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
