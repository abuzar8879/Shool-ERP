-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: powerstudent_demo
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `_prisma_migrations`
--

DROP TABLE IF EXISTS `_prisma_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) NOT NULL,
  `checksum` varchar(64) NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) NOT NULL,
  `logs` text DEFAULT NULL,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `applied_steps_count` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_prisma_migrations`
--

LOCK TABLES `_prisma_migrations` WRITE;
/*!40000 ALTER TABLE `_prisma_migrations` DISABLE KEYS */;
INSERT INTO `_prisma_migrations` VALUES ('0870305a-ba70-4ad4-84ee-3cddb6567e6a','9a31abd403f4e5d54f8867979a55de254e3a2fee81b9bec838da010ce8edc2c6','2026-12-25 07:33:35.684','20261223150000_portal_accounts_registration_fees',NULL,NULL,'2026-12-25 07:33:35.510',1),('2950e1a1-8085-4fe9-bca7-4926e9154142','1c15c1ddb47946fc47793a0f4eebcb6d3ab9b5faeea43889f753a7033772cc73','2026-12-25 07:33:35.706','20261223170000_enquiry_status_document_gate',NULL,NULL,'2026-12-25 07:33:35.685',1),('29d0f3c7-c79a-4c4a-a0da-ae49f2c50e25','6d6d870ff35e43735b89040797c2d86cdedab0db9007e462a0aae55d3fd31d20','2026-12-25 07:33:35.509','20261223090000_public_inquiry_details',NULL,NULL,'2026-12-25 07:33:35.497',1),('4635582c-2502-4f4d-80b0-f5a05d49ac94','5f2e2e93c655f06c72f8bdaa9a363ea44cfcecf13fa4f2ff4dc5fb37f0418072','2026-12-29 10:19:50.360','20261229170000_goods_receipt_phase5',NULL,NULL,'2026-12-29 10:19:50.276',1),('533d24ba-7b0c-40bc-8a85-b2f7260fa3e5','aa19e0c4cbe742f782cdc3b1af6a512be1921f5cde1e0a88ba9c6484d5312e06','2026-12-29 10:19:50.274','20261229165000_purchase_order_foreign_keys',NULL,NULL,'2026-12-29 10:19:50.256',1),('562c6fd9-c15d-4bdd-b336-0c66ead8e7a8','e63013080676958087999a8c4447650242c0470e6b16cf58cb4edef2ca6cdb35','2026-12-25 07:33:35.496','20261222120000_initial_setup',NULL,NULL,'2026-12-25 07:33:33.626',1),('69081a24-2a43-43dd-8322-da084b804edb','03b745bedaca9f1f58ca7f83947ad1fc6f9c8b7b6eeace21e32925af7df63ade','2026-12-26 11:04:47.203','20261227100000_legacy_master_data_sync',NULL,NULL,'2026-12-26 11:04:47.118',1),('6e430376-9042-4f3a-9bd5-3379dbb2c6cd','41933b03340b69e6ce90fceee25af94a36e92028aa6abb9ccb32e050706dc01d','2026-12-29 09:05:01.485','20261229085237_purchase_orders_phase4',NULL,NULL,'2026-12-29 09:05:00.235',1),('6e9a39e7-7d36-4451-be20-594a8c444dc6','c2ac6de739db48ba3f434c32760243c68f416fb849a70abb2e41052f1a9f2ed2','2026-12-26 11:53:20.531','20261227110000_student_fee_assignment',NULL,NULL,'2026-12-26 11:53:20.474',1),('72e4e1be-55ec-464c-bd55-d138a98ac234','80d4612b3acbdf5d0a5da40fa8fcb837754700dc1226367e6a00ea2130bd5d77','2026-12-26 10:05:43.852','20261226120000_fee_head_master',NULL,NULL,'2026-12-26 10:05:43.786',1),('7e73a98a-6238-4fea-932f-3e4055681cd3','18101b6b232bcef2178a9038e5a96f961fc16e48946834bd445d89071c1b50cb','2026-12-26 10:24:55.321','20261226160000_fee_structure_configuration',NULL,NULL,'2026-12-26 10:24:55.253',1),('7f9ea7a5-0650-401d-b33b-ea91751ac142','3ce6615ebdae98dbec12c5b0113e3d9eca17e6eccadafb15a333ba5a70afd5df','2026-12-28 12:59:15.942','20261229103000_late_fee_setup',NULL,NULL,'2026-12-28 12:59:15.584',1),('8a165edb-6942-47e1-929b-4054a6edfaf6','e546cc050516c6f712a2998e3f276b34b1c44fcb195674dde40d1c1452a18b90','2026-12-29 08:32:36.941','20261229160000_purchase_requisition_phase3',NULL,NULL,'2026-12-29 08:32:36.587',1),('9b567ded-f7bd-49f3-a733-f42b864d427e','b213095d43df998850eb675da6c72edaeef437a0a8a712211533f97bc0dd5b5a','2026-12-26 10:08:27.637','20261226130000_fee_head_name_unique',NULL,NULL,'2026-12-26 10:08:27.613',1),('acfac9d7-068a-4ec2-8cba-9f9f8922bbb6','7335e0275929188483ef7e594d5ede00d572ee7467e00b67ae188cbfef8183a9','2026-12-29 07:21:02.244','20261229140000_inventory_phase1_foundation',NULL,NULL,'2026-12-29 07:21:02.120',1),('e6775365-a4e7-4757-9337-ce5192077536','4dc5925b6f4b99312c8afa70d23d23a13f887127df1ffa6d59f6f9138b09db2a','2026-12-26 13:48:43.564','20261227120000_phase5_fee_collection',NULL,NULL,'2026-12-26 13:48:43.462',1),('eae12c29-cd45-4f13-a88e-64c59afba04e','45092e21283d2e7e890d595f3cd2f4e3f462ff00c73bd7b088694c1b20061d9b','2026-12-28 08:50:22.399','20261228110000_fee_reminders',NULL,NULL,'2026-12-28 08:50:22.270',1),('f08afdba-8b7b-4ad8-855d-51581cf19e24','179605e42579645b9ebe54fda60698f687aaf4b6487eccc465748af65fca13fa','2026-12-29 07:30:39.094','20261229150000_inventory_vendor_management',NULL,NULL,'2026-12-29 07:30:39.060',1);
/*!40000 ALTER TABLE `_prisma_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `academicyear`
--

DROP TABLE IF EXISTS `academicyear`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `academicyear` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `name` varchar(80) NOT NULL,
  `startsOn` date NOT NULL,
  `endsOn` date NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 0,
  `isArchived` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `AcademicYear_schoolId_name_key` (`schoolId`,`name`),
  UNIQUE KEY `AcademicYear_schoolId_id_key` (`schoolId`,`id`),
  KEY `AcademicYear_schoolId_isActive_isArchived_idx` (`schoolId`,`isActive`,`isArchived`),
  CONSTRAINT `AcademicYear_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `academicyear`
--

LOCK TABLES `academicyear` WRITE;
/*!40000 ALTER TABLE `academicyear` DISABLE KEYS */;
INSERT INTO `academicyear` VALUES ('cmy4bhe1w0001tu4otzwq4ycx','cmy2ouzai0004tu74iezpieii','2023-2024','2023-04-01','2024-03-31',0,1,'2026-12-26 11:09:21.378','2026-12-26 11:09:21.378'),('cmy4bhe2c0003tu4oaf8gni9a','cmy2ouzai0004tu74iezpieii','2024-2025','2024-04-01','2025-03-31',0,1,'2026-12-26 11:09:21.396','2026-12-26 11:09:21.396'),('cmy4bhe340005tu4oyg5mx7ue','cmy2ouzai0004tu74iezpieii','2025-2026','2025-04-01','2026-03-31',0,0,'2026-12-26 11:09:21.422','2026-12-26 11:09:21.422'),('cmy4bhe4g0007tu4onwy0lpiq','cmy2ouzai0004tu74iezpieii','2026-2027','2026-04-01','2027-03-31',1,0,'2026-12-26 11:09:21.472','2026-12-26 11:09:21.472'),('cmy4bhe4r0009tu4ob2f9u8ui','cmy2ouzai0004tu74iezpieii','2027-2028','2027-04-01','2028-03-31',0,0,'2026-12-26 11:09:21.483','2026-12-26 11:09:21.483');
/*!40000 ALTER TABLE `academicyear` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `academicyearclass`
--

DROP TABLE IF EXISTS `academicyearclass`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `academicyearclass` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `classId` varchar(30) NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `AcademicYearClass_academicYearId_classId_key` (`academicYearId`,`classId`),
  KEY `AcademicYearClass_schoolId_academicYearId_isActive_idx` (`schoolId`,`academicYearId`,`isActive`),
  KEY `AcademicYearClass_classId_isActive_idx` (`classId`,`isActive`),
  CONSTRAINT `AcademicYearClass_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `AcademicYearClass_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `AcademicYearClass_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `academicyearclass`
--

LOCK TABLES `academicyearclass` WRITE;
/*!40000 ALTER TABLE `academicyearclass` DISABLE KEYS */;
INSERT INTO `academicyearclass` VALUES ('cmy4bhe5o000dtu4os9f9cm5d','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',1,'2026-12-26 11:09:21.516','2026-12-26 11:09:21.516'),('cmy4bhe89000ttu4opjfvy8r2','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe82000rtu4o21x6y6ht',1,'2026-12-26 11:09:21.609','2026-12-26 11:09:21.609'),('cmy4bhea30019tu4o7y11sgi7','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe9x0017tu4ozoddqasf',1,'2026-12-26 11:09:21.675','2026-12-26 11:09:21.675'),('cmy4bhebk001ptu4oq2hi5516','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bheb9001ntu4oay9sx9di',1,'2026-12-26 11:09:21.728','2026-12-26 11:09:21.728'),('cmy4bhecz0029tu4ohxksq39l','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhecu0027tu4oe86veh92',1,'2026-12-26 11:09:21.779','2026-12-26 11:09:21.779');
/*!40000 ALTER TABLE `academicyearclass` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `academicyearclasssection`
--

DROP TABLE IF EXISTS `academicyearclasssection`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `academicyearclasssection` (
  `id` varchar(30) NOT NULL,
  `academicYearClassId` varchar(30) NOT NULL,
  `sectionId` varchar(30) NOT NULL,
  `seatLimit` int(11) NOT NULL DEFAULT 0,
  `legacyEnrolledSnapshot` int(11) NOT NULL DEFAULT 0,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `AcademicYearClassSection_academicYearClassId_sectionId_key` (`academicYearClassId`,`sectionId`),
  KEY `AcademicYearClassSection_sectionId_isActive_idx` (`sectionId`,`isActive`),
  CONSTRAINT `AcademicYearClassSection_academicYearClassId_fkey` FOREIGN KEY (`academicYearClassId`) REFERENCES `academicyearclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `AcademicYearClassSection_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `section` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `academicyearclasssection`
--

LOCK TABLES `academicyearclasssection` WRITE;
/*!40000 ALTER TABLE `academicyearclasssection` DISABLE KEYS */;
INSERT INTO `academicyearclasssection` VALUES ('cmy4bhe6o000htu4opzpsrvh3','cmy4bhe5o000dtu4os9f9cm5d','cmy4bhe65000ftu4oorq57d6o',30,26,1,'2026-12-26 11:09:21.552','2026-12-26 11:09:21.552'),('cmy4bhe75000ltu4ofslnlklr','cmy4bhe5o000dtu4os9f9cm5d','cmy4bhe6x000jtu4ovdvyeqbf',30,24,1,'2026-12-26 11:09:21.569','2026-12-26 11:09:21.569'),('cmy4bhe7t000ptu4ofsj69u28','cmy4bhe5o000dtu4os9f9cm5d','cmy4bhe7l000ntu4ooesjk31e',30,22,1,'2026-12-26 11:09:21.593','2026-12-26 11:09:21.593'),('cmy4bhe8y000xtu4oo48fjb1s','cmy4bhe89000ttu4opjfvy8r2','cmy4bhe8k000vtu4oalfcyud0',35,31,1,'2026-12-26 11:09:21.634','2026-12-26 11:09:21.634'),('cmy4bhe9b0011tu4oqfiffe3w','cmy4bhe89000ttu4opjfvy8r2','cmy4bhe95000ztu4osn29yfs2',35,29,1,'2026-12-26 11:09:21.647','2026-12-26 11:09:21.647'),('cmy4bhe9q0015tu4oo0ltn5a3','cmy4bhe89000ttu4opjfvy8r2','cmy4bhe9k0013tu4om749msfb',35,28,1,'2026-12-26 11:09:21.662','2026-12-26 11:09:21.662'),('cmy4bheag001dtu4ohdwuna7g','cmy4bhea30019tu4o7y11sgi7','cmy4bhea9001btu4of6v17nn8',40,36,1,'2026-12-26 11:09:21.688','2026-12-26 11:09:21.688'),('cmy4bheas001htu4o9r0obpkk','cmy4bhea30019tu4o7y11sgi7','cmy4bheam001ftu4on5yjg5xs',40,34,1,'2026-12-26 11:09:21.700','2026-12-26 11:09:21.700'),('cmy4bheb2001ltu4o90h45u37','cmy4bhea30019tu4o7y11sgi7','cmy4bheax001jtu4owkau6e3x',40,30,1,'2026-12-26 11:09:21.710','2026-12-26 11:09:21.710'),('cmy4bhebv001ttu4ooyx1pcxg','cmy4bhebk001ptu4oq2hi5516','cmy4bhebq001rtu4o10shs9vr',45,40,1,'2026-12-26 11:09:21.740','2026-12-26 11:09:21.740'),('cmy4bhec7001xtu4onmkb7oki','cmy4bhebk001ptu4oq2hi5516','cmy4bhec1001vtu4oheaybuyc',45,38,1,'2026-12-26 11:09:21.751','2026-12-26 11:09:21.751'),('cmy4bhecg0021tu4odho1cu1n','cmy4bhebk001ptu4oq2hi5516','cmy4bhecc001ztu4o8vry5e4m',45,35,1,'2026-12-26 11:09:21.760','2026-12-26 11:09:21.760'),('cmy4bhecp0025tu4ohy9n3wnb','cmy4bhebk001ptu4oq2hi5516','cmy4bhecl0023tu4oh08d6hzp',45,32,1,'2026-12-26 11:09:21.769','2026-12-26 11:09:21.769'),('cmy4bhedc002dtu4oi506oe82','cmy4bhecz0029tu4ohxksq39l','cmy4bhed6002btu4ol3p1nfmm',45,39,1,'2026-12-26 11:09:21.792','2026-12-26 11:09:21.792'),('cmy4bhedm002htu4oe6iwnit2','cmy4bhecz0029tu4ohxksq39l','cmy4bhedg002ftu4o1uql2fii',45,37,1,'2026-12-26 11:09:21.802','2026-12-26 11:09:21.802'),('cmy4bhedw002ltu4of61y1fos','cmy4bhecz0029tu4ohxksq39l','cmy4bhedr002jtu4otk445dsg',45,34,1,'2026-12-26 11:09:21.813','2026-12-26 11:09:21.813');
/*!40000 ALTER TABLE `academicyearclasssection` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admissionconfig`
--

DROP TABLE IF EXISTS `admissionconfig`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admissionconfig` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `classId` varchar(30) NOT NULL,
  `version` int(11) NOT NULL DEFAULT 1,
  `requiredFields` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`requiredFields`)),
  `documentTypes` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`documentTypes`)),
  `entranceExamEnabled` tinyint(1) NOT NULL DEFAULT 0,
  `examMaximumScore` decimal(8,2) DEFAULT NULL,
  `interviewEnabled` tinyint(1) NOT NULL DEFAULT 0,
  `interviewRequired` tinyint(1) NOT NULL DEFAULT 0,
  `admissionFee` decimal(12,2) NOT NULL DEFAULT 0.00,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `formFee` decimal(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  UNIQUE KEY `AdmissionConfig_schoolId_academicYearId_classId_version_key` (`schoolId`,`academicYearId`,`classId`,`version`),
  KEY `AdmissionConfig_schoolId_academicYearId_classId_isActive_idx` (`schoolId`,`academicYearId`,`classId`,`isActive`),
  KEY `AdmissionConfig_academicYearId_fkey` (`academicYearId`),
  KEY `AdmissionConfig_classId_fkey` (`classId`),
  CONSTRAINT `AdmissionConfig_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `AdmissionConfig_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `AdmissionConfig_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admissionconfig`
--

LOCK TABLES `admissionconfig` WRITE;
/*!40000 ALTER TABLE `admissionconfig` DISABLE KEYS */;
/*!40000 ALTER TABLE `admissionconfig` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admissiondecision`
--

DROP TABLE IF EXISTS `admissiondecision`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admissiondecision` (
  `id` varchar(30) NOT NULL,
  `applicationId` varchar(30) NOT NULL,
  `decision` enum('APPROVED','REJECTED','RETURNED') NOT NULL,
  `remarks` varchar(1500) NOT NULL,
  `presenterId` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `AdmissionDecision_applicationId_createdAt_idx` (`applicationId`,`createdAt`),
  KEY `AdmissionDecision_presenterId_fkey` (`presenterId`),
  CONSTRAINT `AdmissionDecision_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `AdmissionDecision_presenterId_fkey` FOREIGN KEY (`presenterId`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admissiondecision`
--

LOCK TABLES `admissiondecision` WRITE;
/*!40000 ALTER TABLE `admissiondecision` DISABLE KEYS */;
INSERT INTO `admissiondecision` VALUES ('cmy4fmimo0009tuh4go8hq3ne','cmy4efo7i0003tubspy0xgw5r','APPROVED','Documents verified and fee assignment confirmed.','cmy2ouzpz0006tu7409zllgpx','2026-12-26 13:05:19.056'),('cmy7axwiy0005tu90hvflk87s','cmy6y7c0s0001tuzorc6wkwg6','APPROVED','Required documents verified; approved with Full Payment fee assignment.','cmy2ouzpz0006tu7409zllgpx','2026-12-28 13:17:30.730');
/*!40000 ALTER TABLE `admissiondecision` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `application`
--

DROP TABLE IF EXISTS `application`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `application` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `classId` varchar(30) NOT NULL,
  `sectionId` varchar(30) DEFAULT NULL,
  `reference` varchar(80) DEFAULT NULL,
  `status` enum('DRAFT','REGISTERED','RETURNED','APPROVED','REJECTED','WAITLISTED','CONFIRMED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `applicantName` varchar(160) NOT NULL,
  `applicantData` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`applicantData`)),
  `guardianData` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`guardianData`)),
  `customFieldValues` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`customFieldValues`)),
  `rulesSnapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`rulesSnapshot`)),
  `registeredAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `registrationRequestKey` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Application_schoolId_id_key` (`schoolId`,`id`),
  UNIQUE KEY `Application_schoolId_reference_key` (`schoolId`,`reference`),
  UNIQUE KEY `Application_registrationRequestKey_key` (`registrationRequestKey`),
  KEY `Application_schoolId_academicYearId_classId_status_idx` (`schoolId`,`academicYearId`,`classId`,`status`),
  KEY `Application_academicYearId_fkey` (`academicYearId`),
  KEY `Application_classId_fkey` (`classId`),
  KEY `Application_sectionId_fkey` (`sectionId`),
  CONSTRAINT `Application_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Application_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Application_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Application_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `section` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `application`
--

LOCK TABLES `application` WRITE;
/*!40000 ALTER TABLE `application` DISABLE KEYS */;
INSERT INTO `application` VALUES ('cmy4efo7i0003tubspy0xgw5r','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',NULL,'APP-2026-010','APPROVED','test11 test11 test11','{\"firstName\":\"test11\",\"middleName\":\"test11\",\"lastName\":\"test11\",\"regionalName\":\"test11\",\"dob\":\"2022-11-25\",\"gender\":\"Male\",\"placeOfBirth\":\"test11\",\"nationality\":\"Indian\",\"religion\":\"test11\",\"category\":\"OBC\",\"motherTongue\":\"test11\",\"bloodGroup\":\"A-\",\"aadhaarMasked\":\"XXXX-XXXX-2222\",\"apaarMasked\":\"XXXX-XXXX-3333\",\"studentMobile\":\"3333333333\",\"email\":\"shiv@test11.com\",\"medicalInfo\":\"None\",\"medium\":\"English\",\"admissionType\":\"Fresh Admission\",\"correspondenceAddress\":\"{\\\"houseNo\\\":\\\"test15\\\",\\\"building\\\":\\\"test15\\\",\\\"street\\\":\\\"test15\\\",\\\"area\\\":\\\"test15\\\",\\\"landmark\\\":\\\"test15\\\",\\\"city\\\":\\\"test15\\\",\\\"taluka\\\":\\\"test15\\\",\\\"district\\\":\\\"test15\\\",\\\"state\\\":\\\"test15\\\",\\\"country\\\":\\\"India\\\",\\\"pinCode\\\":\\\"333333\\\",\\\"line1\\\":\\\"test15, test15, test15, test15\\\"}\",\"permanentAddress\":\"{\\\"houseNo\\\":\\\"test15\\\",\\\"building\\\":\\\"test15\\\",\\\"street\\\":\\\"test15\\\",\\\"area\\\":\\\"test15\\\",\\\"landmark\\\":\\\"test15\\\",\\\"city\\\":\\\"test15\\\",\\\"taluka\\\":\\\"test15\\\",\\\"district\\\":\\\"test15\\\",\\\"state\\\":\\\"test15\\\",\\\"country\\\":\\\"India\\\",\\\"pinCode\\\":\\\"333333\\\",\\\"line1\\\":\\\"test15, test15, test15, test15\\\"}\",\"previousEducation\":\"{\\\"schoolName\\\":\\\"Not Applicable\\\",\\\"board\\\":\\\"Not Applicable\\\",\\\"previousClass\\\":\\\"Not Applicable\\\",\\\"academicYear\\\":\\\"Not Applicable\\\",\\\"medium\\\":\\\"Not Applicable\\\",\\\"marksObtained\\\":\\\"Not Applicable\\\",\\\"maxMarks\\\":\\\"Not Applicable\\\",\\\"percentage\\\":\\\"Not Applicable\\\",\\\"result\\\":\\\"Not Applicable\\\",\\\"lcNumber\\\":\\\"Not Applicable\\\"}\"}','{\"name\":\"teest\",\"phone\":\"3333333333\",\"email\":\"shiv@test11.com\",\"relationship\":\"Father\"}','{\"cf-mother-tongue\":\"Marathi\",\"cf-prev-school\":\"test\",\"cf-medical-notes\":\"d\"}','{\"requiredFields\":[],\"documentTypes\":[\"Student Aadhaar card\",\"Student photo\",\"Father photo\",\"Mother photo\",\"Birth certificate\"],\"optionalDocumentTypes\":[\"Student Aadhaar card\"],\"entranceExamEnabled\":false,\"examMaximumScore\":null,\"interviewEnabled\":false,\"interviewRequired\":false,\"admissionFee\":0,\"formFee\":0}','2026-12-26 12:32:00.075','2026-12-26 12:32:00.077','2026-12-26 13:05:18.950','LOCAL-814ac6599568f25ff68cb201a09d74fba5768c444e7606c268e57fec221a35f0'),('cmy4efo960007tubs6qg5ylzx','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bheb9001ntu4oay9sx9di',NULL,'APP-2026-009','REGISTERED','Myra test Deshpande','{\"firstName\":\"Myra\",\"middleName\":\"test\",\"lastName\":\"Deshpande\",\"regionalName\":\"test\",\"dob\":\"2026-12-25\",\"gender\":\"Male\",\"placeOfBirth\":\"\",\"nationality\":\"Indian\",\"religion\":\"\",\"category\":\"\",\"motherTongue\":\"\",\"bloodGroup\":\"\",\"aadhaarMasked\":\"Not Provided\",\"apaarMasked\":\"Not Provided\",\"studentMobile\":\"\",\"email\":\"nikhil.deshpande@example.com\",\"medicalInfo\":\"\",\"medium\":\"English\",\"admissionType\":\"Fresh Admission\",\"correspondenceAddress\":\"{\\\"houseNo\\\":\\\"\\\",\\\"building\\\":\\\"\\\",\\\"street\\\":\\\"\\\",\\\"area\\\":\\\"\\\",\\\"landmark\\\":\\\"\\\",\\\"city\\\":\\\"\\\",\\\"taluka\\\":\\\"\\\",\\\"district\\\":\\\"\\\",\\\"state\\\":\\\"\\\",\\\"country\\\":\\\"India\\\",\\\"pinCode\\\":\\\"\\\",\\\"line1\\\":\\\"\\\"}\",\"permanentAddress\":\"{\\\"houseNo\\\":\\\"\\\",\\\"building\\\":\\\"\\\",\\\"street\\\":\\\"\\\",\\\"area\\\":\\\"\\\",\\\"landmark\\\":\\\"\\\",\\\"city\\\":\\\"\\\",\\\"taluka\\\":\\\"\\\",\\\"district\\\":\\\"\\\",\\\"state\\\":\\\"\\\",\\\"country\\\":\\\"India\\\",\\\"pinCode\\\":\\\"\\\",\\\"line1\\\":\\\"\\\"}\",\"previousEducation\":\"{\\\"schoolName\\\":\\\"\\\",\\\"board\\\":\\\"\\\",\\\"previousClass\\\":\\\"\\\",\\\"academicYear\\\":\\\"2025-2026\\\",\\\"medium\\\":\\\"English\\\",\\\"marksObtained\\\":\\\"\\\",\\\"maxMarks\\\":\\\"\\\",\\\"percentage\\\":\\\"\\\",\\\"result\\\":\\\"\\\",\\\"lcNumber\\\":\\\"\\\"}\"}','{\"name\":\"Nikhil Deshpande\",\"phone\":\"9850044556\",\"email\":\"nikhil.deshpande@example.com\",\"relationship\":\"Father\"}','{}','{\"requiredFields\":[],\"documentTypes\":[\"Student Aadhaar card\",\"Student photo\",\"Father photo\",\"Mother photo\",\"Birth certificate\"],\"optionalDocumentTypes\":[\"Student Aadhaar card\"],\"entranceExamEnabled\":false,\"examMaximumScore\":null,\"interviewEnabled\":false,\"interviewRequired\":false,\"admissionFee\":0,\"formFee\":0}','2026-12-26 12:32:00.137','2026-12-26 12:32:00.139','2026-12-26 12:32:00.139','LOCAL-e43e278761d6b2d322ed8088222192560232d801ca907bbe5a4be4a7f21567b6'),('cmy4efocj000btubs48uxag5h','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',NULL,'APP-2026-008','REGISTERED','Vivaan dilip Joshi','{\"firstName\":\"Vivaan\",\"middleName\":\"dilip\",\"lastName\":\"Joshi\",\"regionalName\":\"test\",\"dob\":\"2022-03-02\",\"gender\":\"Male\",\"placeOfBirth\":\"\",\"nationality\":\"Indian\",\"religion\":\"\",\"category\":\"\",\"motherTongue\":\"\",\"bloodGroup\":\"\",\"aadhaarMasked\":\"Not Provided\",\"apaarMasked\":\"Not Provided\",\"studentMobile\":\"\",\"email\":\"sandeep.joshi@example.com\",\"medicalInfo\":\"\",\"medium\":\"English\",\"admissionType\":\"Fresh Admission\",\"correspondenceAddress\":\"{\\\"houseNo\\\":\\\"\\\",\\\"building\\\":\\\"\\\",\\\"street\\\":\\\"\\\",\\\"area\\\":\\\"\\\",\\\"landmark\\\":\\\"\\\",\\\"city\\\":\\\"\\\",\\\"taluka\\\":\\\"\\\",\\\"district\\\":\\\"\\\",\\\"state\\\":\\\"\\\",\\\"country\\\":\\\"India\\\",\\\"pinCode\\\":\\\"\\\",\\\"line1\\\":\\\"\\\"}\",\"permanentAddress\":\"{\\\"houseNo\\\":\\\"\\\",\\\"building\\\":\\\"\\\",\\\"street\\\":\\\"\\\",\\\"area\\\":\\\"\\\",\\\"landmark\\\":\\\"\\\",\\\"city\\\":\\\"\\\",\\\"taluka\\\":\\\"\\\",\\\"district\\\":\\\"\\\",\\\"state\\\":\\\"\\\",\\\"country\\\":\\\"India\\\",\\\"pinCode\\\":\\\"\\\",\\\"line1\\\":\\\"\\\"}\",\"previousEducation\":\"{\\\"schoolName\\\":\\\"\\\",\\\"board\\\":\\\"\\\",\\\"previousClass\\\":\\\"\\\",\\\"academicYear\\\":\\\"2025-2026\\\",\\\"medium\\\":\\\"English\\\",\\\"marksObtained\\\":\\\"\\\",\\\"maxMarks\\\":\\\"\\\",\\\"percentage\\\":\\\"\\\",\\\"result\\\":\\\"\\\",\\\"lcNumber\\\":\\\"\\\"}\"}','{\"name\":\"Sandeep Joshi\",\"phone\":\"9823011223\",\"email\":\"sandeep.joshi@example.com\",\"relationship\":\"Father\"}','{}','{\"requiredFields\":[],\"documentTypes\":[\"Student Aadhaar card\",\"Student photo\",\"Father photo\",\"Mother photo\",\"Birth certificate\"],\"optionalDocumentTypes\":[\"Student Aadhaar card\"],\"entranceExamEnabled\":false,\"examMaximumScore\":null,\"interviewEnabled\":false,\"interviewRequired\":false,\"admissionFee\":0,\"formFee\":0}','2026-12-26 12:32:00.257','2026-12-26 12:32:00.259','2026-12-26 12:32:00.259','LOCAL-3314278b0335cdb2af31ee216f90d0620df94f38660003cff6dc62ce64e546c6'),('cmy6y7c0s0001tuzorc6wkwg6','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',NULL,'APP-2026-011','APPROVED','sample1 sample1 sample1','{\"firstName\":\"sample1\",\"middleName\":\"sample1\",\"lastName\":\"sample1\",\"regionalName\":\"sample1\",\"dob\":\"2026-12-23\",\"gender\":\"Male\",\"placeOfBirth\":\"test\",\"nationality\":\"test\",\"religion\":\"test\",\"category\":\"General\",\"motherTongue\":\"test\",\"bloodGroup\":\"A+\",\"aadhaarMasked\":\"XXXX-XXXX-3333\",\"apaarMasked\":\"XXXX-XXXX-3333\",\"studentMobile\":\"3333333333\",\"email\":\"—\",\"medicalInfo\":\"e\",\"medium\":\"English\",\"admissionType\":\"Fresh Admission\",\"correspondenceAddress\":\"{\\\"houseNo\\\":\\\"test\\\",\\\"building\\\":\\\"test\\\",\\\"street\\\":\\\"test\\\",\\\"area\\\":\\\"test\\\",\\\"landmark\\\":\\\"test\\\",\\\"city\\\":\\\"test\\\",\\\"taluka\\\":\\\"test\\\",\\\"district\\\":\\\"test\\\",\\\"state\\\":\\\"test\\\",\\\"country\\\":\\\"India\\\",\\\"pinCode\\\":\\\"333333\\\",\\\"line1\\\":\\\"test, test, test, test\\\"}\",\"permanentAddress\":\"{\\\"houseNo\\\":\\\"test\\\",\\\"building\\\":\\\"test\\\",\\\"street\\\":\\\"test\\\",\\\"area\\\":\\\"test\\\",\\\"landmark\\\":\\\"test\\\",\\\"city\\\":\\\"test\\\",\\\"taluka\\\":\\\"test\\\",\\\"district\\\":\\\"test\\\",\\\"state\\\":\\\"test\\\",\\\"country\\\":\\\"India\\\",\\\"pinCode\\\":\\\"333333\\\",\\\"line1\\\":\\\"test, test, test, test\\\"}\",\"previousEducation\":\"{\\\"schoolName\\\":\\\"Not Applicable\\\",\\\"board\\\":\\\"Not Applicable\\\",\\\"previousClass\\\":\\\"Not Applicable\\\",\\\"academicYear\\\":\\\"Not Applicable\\\",\\\"medium\\\":\\\"Not Applicable\\\",\\\"marksObtained\\\":\\\"Not Applicable\\\",\\\"maxMarks\\\":\\\"Not Applicable\\\",\\\"percentage\\\":\\\"Not Applicable\\\",\\\"result\\\":\\\"Not Applicable\\\",\\\"lcNumber\\\":\\\"Not Applicable\\\"}\"}','{\"name\":\"test\",\"phone\":\"3333333333\",\"email\":\"\",\"relationship\":\"Father\"}','{\"cf-mother-tongue\":\"Marathi\",\"cf-prev-school\":\"tst\"}','{\"requiredFields\":[],\"documentTypes\":[\"Student Aadhaar card\",\"Student photo\",\"Father photo\",\"Mother photo\",\"Birth certificate\"],\"optionalDocumentTypes\":[\"Student Aadhaar card\"],\"entranceExamEnabled\":false,\"examMaximumScore\":null,\"interviewEnabled\":false,\"interviewRequired\":false,\"admissionFee\":0,\"formFee\":0}','2026-12-28 07:20:55.693','2026-12-28 07:20:55.701','2026-12-28 13:17:30.667','LOCAL-b1608409270f560d204906c44a70f09a23a0f00392e45b82c186167509bfdbd5');
/*!40000 ALTER TABLE `application` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `applicationdocument`
--

DROP TABLE IF EXISTS `applicationdocument`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `applicationdocument` (
  `id` varchar(30) NOT NULL,
  `applicationId` varchar(30) NOT NULL,
  `typeSnapshot` varchar(120) NOT NULL,
  `filePath` varchar(500) NOT NULL,
  `reviewStatus` varchar(30) NOT NULL DEFAULT 'PENDING',
  `remarks` varchar(1000) DEFAULT NULL,
  `reviewedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `ApplicationDocument_applicationId_reviewStatus_idx` (`applicationId`,`reviewStatus`),
  CONSTRAINT `ApplicationDocument_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `applicationdocument`
--

LOCK TABLES `applicationdocument` WRITE;
/*!40000 ALTER TABLE `applicationdocument` DISABLE KEYS */;
INSERT INTO `applicationdocument` VALUES ('cmy4esxpv000ftubsezphgn3d','cmy4efo7i0003tubspy0xgw5r','Student Aadhaar card','uploads/demo/6e89cab5c24586fc-262729564.jpg','APPROVED',NULL,'2026-12-26 12:43:08.773','2026-12-26 12:42:18.930'),('cmy4esxqt000htubsanjub247','cmy4efo7i0003tubspy0xgw5r','Student photo','uploads/demo/a71f6e2a205f2c7c-dummy_signature.jpg','APPROVED',NULL,'2026-12-26 12:43:07.688','2026-12-26 12:42:18.965'),('cmy4esxre000jtubsc5p13dhd','cmy4efo7i0003tubspy0xgw5r','Father photo','uploads/demo/cc356f13ed3b0fee-dummyprofile.png','APPROVED',NULL,'2026-12-26 12:43:06.295','2026-12-26 12:42:18.987'),('cmy4esxrz000ltubs8butscih','cmy4efo7i0003tubspy0xgw5r','Mother photo','uploads/demo/ea8cecf3548f8d47-dummyprofile.png','APPROVED',NULL,'2026-12-26 12:43:05.621','2026-12-26 12:42:19.008'),('cmy4esxsm000ntubs9368cbal','cmy4efo7i0003tubspy0xgw5r','Birth certificate','uploads/demo/69e957c9fdb56aa9-262729564.jpg','APPROVED',NULL,'2026-12-26 12:43:03.977','2026-12-26 12:42:19.030'),('cmy6y7c6b0005tuzowil9mw8i','cmy6y7c0s0001tuzorc6wkwg6','Student Aadhaar card','uploads/demo/4a0c2e20551f418f-f22.jpg','APPROVED',NULL,'2026-12-28 07:21:07.055','2026-12-28 07:20:55.907'),('cmy6y7c810007tuzod7ucit03','cmy6y7c0s0001tuzorc6wkwg6','Student photo','uploads/demo/15fb6004-aaa0-4ee2-8815-b824348275cf-APP-2026-011-student-photo.png','APPROVED',NULL,'2026-12-28 07:21:06.232','2026-12-28 07:20:55.969'),('cmy6y7c9m0009tuzoshxujgj8','cmy6y7c0s0001tuzorc6wkwg6','Father photo','uploads/demo/d1f66164d2be818d-262729564.jpg','APPROVED',NULL,'2026-12-28 07:21:04.837','2026-12-28 07:20:56.026'),('cmy6y7cb2000btuzof3odlitn','cmy6y7c0s0001tuzorc6wkwg6','Mother photo','uploads/demo/13644921329868c4-262729564.jpg','APPROVED',NULL,'2026-12-28 07:21:04.240','2026-12-28 07:20:56.078'),('cmy6y7cc9000dtuzo47gvsq7b','cmy6y7c0s0001tuzorc6wkwg6','Birth certificate','uploads/demo/9b48d3750fe157fc-f22.jpg','APPROVED',NULL,'2026-12-28 07:21:03.114','2026-12-28 07:20:56.121');
/*!40000 ALTER TABLE `applicationdocument` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `applicationguardian`
--

DROP TABLE IF EXISTS `applicationguardian`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `applicationguardian` (
  `applicationId` varchar(30) NOT NULL,
  `guardianId` varchar(30) NOT NULL,
  `relationship` varchar(80) DEFAULT NULL,
  `isPrimary` tinyint(1) NOT NULL DEFAULT 0,
  `contactAllowed` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`applicationId`,`guardianId`),
  KEY `ApplicationGuardian_guardianId_idx` (`guardianId`),
  CONSTRAINT `ApplicationGuardian_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `ApplicationGuardian_guardianId_fkey` FOREIGN KEY (`guardianId`) REFERENCES `guardian` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `applicationguardian`
--

LOCK TABLES `applicationguardian` WRITE;
/*!40000 ALTER TABLE `applicationguardian` DISABLE KEYS */;
INSERT INTO `applicationguardian` VALUES ('cmy4efo7i0003tubspy0xgw5r','cmy4efo800005tubsle226zph','Father',1,1),('cmy4efo960007tubs6qg5ylzx','cmy4efo9a0009tubsnp987pvt','Father',1,1),('cmy4efocj000btubs48uxag5h','cmy4efoco000dtubswpf326wj','Father',1,1),('cmy6y7c0s0001tuzorc6wkwg6','cmy6y7c230003tuzogc1tv1b6','Father',1,1);
/*!40000 ALTER TABLE `applicationguardian` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `demopayment`
--

DROP TABLE IF EXISTS `demopayment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `demopayment` (
  `id` varchar(30) NOT NULL,
  `applicationId` varchar(30) NOT NULL,
  `requestKey` varchar(100) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `methodLabel` varchar(60) NOT NULL,
  `status` enum('POSTED','REVERSED') NOT NULL DEFAULT 'POSTED',
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `purpose` enum('APPLICATION_FORM_FEE','ADMISSION_FEE') NOT NULL DEFAULT 'ADMISSION_FEE',
  PRIMARY KEY (`id`),
  UNIQUE KEY `DemoPayment_requestKey_key` (`requestKey`),
  KEY `DemoPayment_applicationId_status_createdAt_idx` (`applicationId`,`status`,`createdAt`),
  CONSTRAINT `DemoPayment_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `demopayment`
--

LOCK TABLES `demopayment` WRITE;
/*!40000 ALTER TABLE `demopayment` DISABLE KEYS */;
/*!40000 ALTER TABLE `demopayment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `department`
--

DROP TABLE IF EXISTS `department`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `department` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `name` varchar(120) NOT NULL,
  `code` varchar(30) NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Department_schoolId_code_key` (`schoolId`,`code`),
  KEY `Department_schoolId_isActive_name_idx` (`schoolId`,`isActive`,`name`),
  KEY `Department_createdById_fkey` (`createdById`),
  KEY `Department_updatedById_fkey` (`updatedById`),
  CONSTRAINT `Department_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Department_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Department_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `department`
--

LOCK TABLES `department` WRITE;
/*!40000 ALTER TABLE `department` DISABLE KEYS */;
INSERT INTO `department` VALUES ('cmy8ge81m0001tur00ypwm1pl','cmy2ouzai0004tu74iezpieii','Account','AC01',1,'cmy2ouzpz0006tu7409zllgpx','2026-12-29 08:37:56.403',NULL,'2026-12-29 08:37:56.403');
/*!40000 ALTER TABLE `department` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enquiry`
--

DROP TABLE IF EXISTS `enquiry`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `enquiry` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `classId` varchar(30) DEFAULT NULL,
  `applicantName` varchar(160) NOT NULL,
  `guardianName` varchar(160) DEFAULT NULL,
  `phone` varchar(40) DEFAULT NULL,
  `source` varchar(100) DEFAULT NULL,
  `isArchived` tinyint(1) NOT NULL DEFAULT 0,
  `applicationId` varchar(30) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `status` enum('NEW','FOLLOW_UP_PENDING','INTERESTED','NOT_INTERESTED') NOT NULL DEFAULT 'NEW',
  PRIMARY KEY (`id`),
  UNIQUE KEY `Enquiry_applicationId_key` (`applicationId`),
  KEY `Enquiry_schoolId_academicYearId_classId_isArchived_idx` (`schoolId`,`academicYearId`,`classId`,`isArchived`),
  KEY `Enquiry_schoolId_applicantName_idx` (`schoolId`,`applicantName`),
  KEY `Enquiry_academicYearId_fkey` (`academicYearId`),
  KEY `Enquiry_classId_fkey` (`classId`),
  CONSTRAINT `Enquiry_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Enquiry_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `Enquiry_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Enquiry_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enquiry`
--

LOCK TABLES `enquiry` WRITE;
/*!40000 ALTER TABLE `enquiry` DISABLE KEYS */;
/*!40000 ALTER TABLE `enquiry` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enquirystatushistory`
--

DROP TABLE IF EXISTS `enquirystatushistory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `enquirystatushistory` (
  `id` varchar(30) NOT NULL,
  `enquiryId` varchar(30) NOT NULL,
  `fromStatus` enum('NEW','FOLLOW_UP_PENDING','INTERESTED','NOT_INTERESTED') DEFAULT NULL,
  `toStatus` enum('NEW','FOLLOW_UP_PENDING','INTERESTED','NOT_INTERESTED') NOT NULL,
  `note` text NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `EnquiryStatusHistory_enquiryId_createdAt_idx` (`enquiryId`,`createdAt`),
  CONSTRAINT `EnquiryStatusHistory_enquiryId_fkey` FOREIGN KEY (`enquiryId`) REFERENCES `enquiry` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enquirystatushistory`
--

LOCK TABLES `enquirystatushistory` WRITE;
/*!40000 ALTER TABLE `enquirystatushistory` DISABLE KEYS */;
/*!40000 ALTER TABLE `enquirystatushistory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enrolment`
--

DROP TABLE IF EXISTS `enrolment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `enrolment` (
  `id` varchar(30) NOT NULL,
  `studentId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `sectionId` varchar(30) NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `confirmedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `cancelledAt` datetime(3) DEFAULT NULL,
  `cancelReason` varchar(1000) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Enrolment_studentId_academicYearId_key` (`studentId`,`academicYearId`),
  KEY `Enrolment_academicYearId_sectionId_isActive_idx` (`academicYearId`,`sectionId`,`isActive`),
  KEY `Enrolment_sectionId_fkey` (`sectionId`),
  CONSTRAINT `Enrolment_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Enrolment_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `section` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Enrolment_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enrolment`
--

LOCK TABLES `enrolment` WRITE;
/*!40000 ALTER TABLE `enrolment` DISABLE KEYS */;
/*!40000 ALTER TABLE `enrolment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `entranceexamslot`
--

DROP TABLE IF EXISTS `entranceexamslot`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `entranceexamslot` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `classId` varchar(30) NOT NULL,
  `startsAt` datetime(3) NOT NULL,
  `capacity` int(11) NOT NULL,
  `maximumScore` decimal(8,2) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `EntranceExamSlot_schoolId_academicYearId_classId_startsAt_idx` (`schoolId`,`academicYearId`,`classId`,`startsAt`),
  KEY `EntranceExamSlot_academicYearId_fkey` (`academicYearId`),
  KEY `EntranceExamSlot_classId_fkey` (`classId`),
  CONSTRAINT `EntranceExamSlot_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `EntranceExamSlot_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `EntranceExamSlot_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `entranceexamslot`
--

LOCK TABLES `entranceexamslot` WRITE;
/*!40000 ALTER TABLE `entranceexamslot` DISABLE KEYS */;
/*!40000 ALTER TABLE `entranceexamslot` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `examresult`
--

DROP TABLE IF EXISTS `examresult`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `examresult` (
  `id` varchar(30) NOT NULL,
  `applicationId` varchar(30) NOT NULL,
  `slotId` varchar(30) NOT NULL,
  `score` decimal(8,2) NOT NULL,
  `remarks` varchar(1000) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ExamResult_applicationId_slotId_key` (`applicationId`,`slotId`),
  KEY `ExamResult_slotId_fkey` (`slotId`),
  CONSTRAINT `ExamResult_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `ExamResult_slotId_fkey` FOREIGN KEY (`slotId`) REFERENCES `entranceexamslot` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `examresult`
--

LOCK TABLES `examresult` WRITE;
/*!40000 ALTER TABLE `examresult` DISABLE KEYS */;
/*!40000 ALTER TABLE `examresult` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feehead`
--

DROP TABLE IF EXISTS `feehead`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `feehead` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `name` varchar(120) NOT NULL,
  `code` varchar(30) NOT NULL,
  `description` text DEFAULT NULL,
  `defaultAmount` decimal(12,2) DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `FeeHead_schoolId_code_key` (`schoolId`,`code`),
  UNIQUE KEY `FeeHead_schoolId_name_key` (`schoolId`,`name`),
  KEY `FeeHead_schoolId_isActive_name_idx` (`schoolId`,`isActive`,`name`),
  KEY `FeeHead_createdById_idx` (`createdById`),
  KEY `FeeHead_updatedById_idx` (`updatedById`),
  CONSTRAINT `FeeHead_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeHead_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeHead_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feehead`
--

LOCK TABLES `feehead` WRITE;
/*!40000 ALTER TABLE `feehead` DISABLE KEYS */;
INSERT INTO `feehead` VALUES ('cmy49gupe0001tuvgg76kzijb','cmy2ouzai0004tu74iezpieii','ADMISSION FEE','AF','admision time fee',400.00,1,'cmy2ouzpz0006tu7409zllgpx','2026-12-26 10:12:57.071','cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:38:40.999'),('cmy4c88vi0009tuu4zqfra2xy','cmy2ouzai0004tu74iezpieii','TUITION FEE','TUI','FOR TUTION',1000.00,1,'cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:30:14.382',NULL,'2026-12-26 11:30:14.382'),('cmy7b8uu90001tus0shyeeabp','cmy2ouzai0004tu74iezpieii','LATE FEES','LATE','System Fee Head for charges configured in Late Fee Setup.',NULL,1,'cmy2ouzpz0006tu7409zllgpx','2026-12-28 13:26:01.761',NULL,'2026-12-28 13:26:01.761');
/*!40000 ALTER TABLE `feehead` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feereminder`
--

DROP TABLE IF EXISTS `feereminder`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `feereminder` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `studentId` varchar(30) NOT NULL,
  `assignmentId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `classId` varchar(30) NOT NULL,
  `pendingAmount` decimal(12,2) NOT NULL,
  `message` text NOT NULL,
  `status` enum('DEMO_SENT') NOT NULL DEFAULT 'DEMO_SENT',
  `requestKey` varchar(100) NOT NULL,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `FeeReminder_requestKey_key` (`requestKey`),
  KEY `FeeReminder_schoolId_academicYearId_classId_createdAt_idx` (`schoolId`,`academicYearId`,`classId`,`createdAt`),
  KEY `FeeReminder_schoolId_studentId_createdAt_idx` (`schoolId`,`studentId`,`createdAt`),
  KEY `FeeReminder_assignmentId_createdAt_idx` (`assignmentId`,`createdAt`),
  KEY `FeeReminder_studentId_fkey` (`studentId`),
  KEY `FeeReminder_academicYearId_fkey` (`academicYearId`),
  KEY `FeeReminder_classId_fkey` (`classId`),
  KEY `FeeReminder_createdById_fkey` (`createdById`),
  CONSTRAINT `FeeReminder_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeReminder_assignmentId_fkey` FOREIGN KEY (`assignmentId`) REFERENCES `studentfeeassignment` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeReminder_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeReminder_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeReminder_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeReminder_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feereminder`
--

LOCK TABLES `feereminder` WRITE;
/*!40000 ALTER TABLE `feereminder` DISABLE KEYS */;
INSERT INTO `feereminder` VALUES ('cmy71l1u80001tua06744ui9v','cmy2ouzai0004tu74iezpieii','cmy4fmiku0001tuh47sj3mf79','cmy4fmilb0003tuh44z9bvrmx','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',350.00,'Dear Parent, this is a reminder that fees of ₹350.00 are outstanding for test11 test11 test11 for the academic year 2026-2027. Kindly arrange payment. Thank you.','DEMO_SENT','1a70eb5d-7c14-44c3-830b-05ead5437257:cmy4fmilb0003tuh44z9bvrmx','cmy2ouzpz0006tu7409zllgpx','2026-12-28 08:55:34.542');
/*!40000 ALTER TABLE `feereminder` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `fees_receipt`
--

DROP TABLE IF EXISTS `fees_receipt`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `fees_receipt` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `assignmentId` varchar(30) NOT NULL,
  `applicationId` varchar(30) NOT NULL,
  `studentId` varchar(30) NOT NULL,
  `receiptNumber` varchar(80) NOT NULL,
  `requestKey` varchar(100) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `paymentMode` enum('CASH','CHEQUE','DD','ONLINE_QR_DEMO') NOT NULL,
  `status` enum('PENDING','SUCCESS','FAILED') NOT NULL DEFAULT 'PENDING',
  `paymentData` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`paymentData`)),
  `isDemo` tinyint(1) NOT NULL DEFAULT 0,
  `createdById` varchar(30) NOT NULL,
  `resolvedById` varchar(30) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `resolvedAt` datetime(3) DEFAULT NULL,
  `lateFeeAmount` decimal(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  UNIQUE KEY `fees_receipt_requestKey_key` (`requestKey`),
  UNIQUE KEY `fees_receipt_schoolId_receiptNumber_key` (`schoolId`,`receiptNumber`),
  KEY `fees_receipt_schoolId_assignmentId_status_createdAt_idx` (`schoolId`,`assignmentId`,`status`,`createdAt`),
  KEY `fees_receipt_applicationId_status_idx` (`applicationId`,`status`),
  KEY `fees_receipt_assignmentId_fkey` (`assignmentId`),
  KEY `fees_receipt_studentId_fkey` (`studentId`),
  KEY `fees_receipt_createdById_fkey` (`createdById`),
  KEY `fees_receipt_resolvedById_fkey` (`resolvedById`),
  CONSTRAINT `fees_receipt_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_assignmentId_fkey` FOREIGN KEY (`assignmentId`) REFERENCES `studentfeeassignment` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_resolvedById_fkey` FOREIGN KEY (`resolvedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `fees_receipt`
--

LOCK TABLES `fees_receipt` WRITE;
/*!40000 ALTER TABLE `fees_receipt` DISABLE KEYS */;
INSERT INTO `fees_receipt` VALUES ('cmy4hg8x70001tu3g7cvetomw','cmy2ouzai0004tu74iezpieii','cmy4fmilb0003tuh44z9bvrmx','cmy4efo7i0003tubspy0xgw5r','cmy4fmiku0001tuh47sj3mf79','FEES-2026-75778E56E969','5ee738e8-2603-49d1-9a80-50f0a30fa12d',350.00,'CASH','SUCCESS','{\"receiptDate\":\"2026-12-26\",\"remarks\":\"test\"}',0,'cmy2ouzpz0006tu7409zllgpx',NULL,'2026-12-26 13:56:25.767',NULL,0.00),('cmy6tsv6f0001tue4kbmq4hqg','cmy2ouzai0004tu74iezpieii','cmy4fmilb0003tuh44z9bvrmx','cmy4efo7i0003tubspy0xgw5r','cmy4fmiku0001tuh47sj3mf79','FEES-2026-42DF4AF1DFF3','f6e68aac-29da-49b0-a0a3-6fdd23f61f36',350.00,'CASH','SUCCESS','{\"receiptDate\":\"2026-12-28\",\"remarks\":\"\"}',0,'cmy2ouzpz0006tu7409zllgpx',NULL,'2026-12-28 05:17:42.228',NULL,0.00),('cmy6v47pb0001tuxk1l185ub7','cmy2ouzai0004tu74iezpieii','cmy4fmilb0003tuh44z9bvrmx','cmy4efo7i0003tubspy0xgw5r','cmy4fmiku0001tuh47sj3mf79','FEES-2026-47BC7643FBB8','2b775fd3-76eb-485d-a842-ada263a39ea7',350.00,'CASH','SUCCESS','{\"receiptDate\":\"2026-12-28\",\"remarks\":\"test\"}',0,'cmy2ouzpz0006tu7409zllgpx',NULL,'2026-12-28 05:54:31.295',NULL,0.00),('cmy7b8uuk0003tus09unpm265','cmy2ouzai0004tu74iezpieii','cmy7axwig0003tu90yheloy0n','cmy6y7c0s0001tuzorc6wkwg6','cmy7axwgv0001tu90gribclrb','FEES-2026-1F3DFB193734','b1fa9773-352d-4ce8-a4a4-85edf1a9b95f',316.74,'DD','SUCCESS','{\"remarks\":\"test\",\"ddNumber\":\"4444\",\"ddDate\":\"2026-12-28\",\"bankName\":\"sbi\"}',0,'cmy2ouzpz0006tu7409zllgpx','cmy2ouzpz0006tu7409zllgpx','2026-12-28 13:26:01.772','2026-12-28 13:26:17.418',200.00),('cmy7bbn0i0008tus0btsq896z','cmy2ouzai0004tu74iezpieii','cmy7axwig0003tu90yheloy0n','cmy6y7c0s0001tuzorc6wkwg6','cmy7axwgv0001tu90gribclrb','FEES-2026-FC5F6B9CF4A7','a87f6cb2-3ffb-42cb-be9e-4f296c263294',116.66,'CASH','SUCCESS','{\"receiptDate\":\"2026-12-28\",\"remarks\":\"test\"}',0,'cmy2ouzpz0006tu7409zllgpx',NULL,'2026-12-28 13:28:11.586',NULL,0.00);
/*!40000 ALTER TABLE `fees_receipt` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `fees_receipt_details`
--

DROP TABLE IF EXISTS `fees_receipt_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `fees_receipt_details` (
  `id` varchar(30) NOT NULL,
  `feeReceiptId` varchar(30) NOT NULL,
  `feeHeadId` varchar(30) NOT NULL,
  `installmentId` varchar(30) DEFAULT NULL,
  `feeHeadNameSnapshot` varchar(120) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fees_receipt_details_feeReceiptId_idx` (`feeReceiptId`),
  KEY `fees_receipt_details_feeHeadId_idx` (`feeHeadId`),
  KEY `fees_receipt_details_installmentId_idx` (`installmentId`),
  CONSTRAINT `fees_receipt_details_feeHeadId_fkey` FOREIGN KEY (`feeHeadId`) REFERENCES `feehead` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_details_feeReceiptId_fkey` FOREIGN KEY (`feeReceiptId`) REFERENCES `fees_receipt` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fees_receipt_details_installmentId_fkey` FOREIGN KEY (`installmentId`) REFERENCES `studentfeeinstallment` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `fees_receipt_details`
--

LOCK TABLES `fees_receipt_details` WRITE;
/*!40000 ALTER TABLE `fees_receipt_details` DISABLE KEYS */;
INSERT INTO `fees_receipt_details` VALUES ('cmy4hg8x80003tu3gdwzmrkmz','cmy4hg8x70001tu3g7cvetomw','cmy49gupe0001tuvgg76kzijb','cmy4fmilc0004tuh45jo92ykm','Admission Fee',350.00),('cmy6tsv6g0003tue44kviez97','cmy6tsv6f0001tue4kbmq4hqg','cmy49gupe0001tuvgg76kzijb','cmy4fmilc0005tuh4g61m04by','Admission Fee',50.00),('cmy6tsv6g0004tue4f8cgxusi','cmy6tsv6f0001tue4kbmq4hqg','cmy4c88vi0009tuu4zqfra2xy','cmy4fmilc0005tuh4g61m04by','Tuition Fee',300.00),('cmy6v47pc0003tuxk3hhdnh5z','cmy6v47pb0001tuxk1l185ub7','cmy4c88vi0009tuu4zqfra2xy','cmy4fmilc0006tuh4od9i8vga','Tuition Fee',350.00),('cmy7b8uul0005tus06u9l8wy3','cmy7b8uuk0003tus09unpm265','cmy49gupe0001tuvgg76kzijb','cmy7b58060000tux8c5wuzaji','ADMISSION FEE',116.74),('cmy7b8uul0006tus06315iei2','cmy7b8uuk0003tus09unpm265','cmy7b8uu90001tus0shyeeabp',NULL,'LATE FEES',200.00),('cmy7bbn0i000atus0vqbx12t5','cmy7bbn0i0008tus0btsq896z','cmy49gupe0001tuvgg76kzijb','cmy7b58070001tux8jqywlwwq','ADMISSION FEE',116.66);
/*!40000 ALTER TABLE `fees_receipt_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feestructure`
--

DROP TABLE IF EXISTS `feestructure`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `feestructure` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `classId` varchar(30) NOT NULL,
  `versionNumber` int(11) NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `activeKey` varchar(6) DEFAULT NULL,
  `totalAmount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `FeeStructure_schoolId_academicYearId_classId_versionNumber_key` (`schoolId`,`academicYearId`,`classId`,`versionNumber`),
  UNIQUE KEY `FeeStructure_schoolId_academicYearId_classId_activeKey_key` (`schoolId`,`academicYearId`,`classId`,`activeKey`),
  KEY `FeeStructure_schoolId_academicYearId_classId_isActive_idx` (`schoolId`,`academicYearId`,`classId`,`isActive`),
  KEY `FeeStructure_createdById_idx` (`createdById`),
  KEY `FeeStructure_updatedById_idx` (`updatedById`),
  KEY `FeeStructure_academicYearId_fkey` (`academicYearId`),
  KEY `FeeStructure_classId_fkey` (`classId`),
  CONSTRAINT `FeeStructure_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeStructure_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeStructure_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeStructure_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeStructure_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feestructure`
--

LOCK TABLES `feestructure` WRITE;
/*!40000 ALTER TABLE `feestructure` DISABLE KEYS */;
INSERT INTO `feestructure` VALUES ('cmy4c3nh90001tung35ozpefs','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',1,0,NULL,500.00,'cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:26:40.026','cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:27:48.159'),('cmy4c543e0001tuu48dfv0qcu','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',2,0,NULL,500.00,'cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:27:48.208','cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:28:42.627'),('cmy4c6gqv0005tuu42z5n15kp','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',3,0,NULL,500.00,'cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:28:51.271','cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:36:57.486'),('cmy4cgvxl000btuu40wufyk64','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',4,0,NULL,1500.00,'cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:36:57.512','cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:37:14.800'),('cmy4ch9a8000gtuu4k2aukkbk','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',5,0,NULL,1400.00,'cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:37:14.816','cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:45:23.936'),('cmy4crqqo0001tu185gn5dla7','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',6,0,NULL,1000.00,'cmy2ouzpz0006tu7409zllgpx','2026-12-26 11:45:23.987','cmy2ouzpz0006tu7409zllgpx','2026-12-26 12:00:42.422'),('cmy4dbfhj0001tuwoshacdf8o','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',7,1,'ACTIVE',1400.00,'cmy2ouzpz0006tu7409zllgpx','2026-12-26 12:00:42.525',NULL,'2026-12-26 12:00:42.525');
/*!40000 ALTER TABLE `feestructure` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feestructuredetail`
--

DROP TABLE IF EXISTS `feestructuredetail`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `feestructuredetail` (
  `id` varchar(30) NOT NULL,
  `feeStructureId` varchar(30) NOT NULL,
  `feeHeadId` varchar(30) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `FeeStructureDetail_feeStructureId_feeHeadId_key` (`feeStructureId`,`feeHeadId`),
  KEY `FeeStructureDetail_feeHeadId_idx` (`feeHeadId`),
  CONSTRAINT `FeeStructureDetail_feeHeadId_fkey` FOREIGN KEY (`feeHeadId`) REFERENCES `feehead` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `FeeStructureDetail_feeStructureId_fkey` FOREIGN KEY (`feeStructureId`) REFERENCES `feestructure` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feestructuredetail`
--

LOCK TABLES `feestructuredetail` WRITE;
/*!40000 ALTER TABLE `feestructuredetail` DISABLE KEYS */;
INSERT INTO `feestructuredetail` VALUES ('cmy4c3nha0003tungtbiy0fjd','cmy4c3nh90001tung35ozpefs','cmy49gupe0001tuvgg76kzijb',500.00,'2026-12-26 11:26:40.026','2026-12-26 11:26:40.026'),('cmy4c543e0003tuu4m6bnjhg7','cmy4c543e0001tuu48dfv0qcu','cmy49gupe0001tuvgg76kzijb',500.00,'2026-12-26 11:27:48.208','2026-12-26 11:27:48.208'),('cmy4c6gqw0007tuu463avpodj','cmy4c6gqv0005tuu42z5n15kp','cmy49gupe0001tuvgg76kzijb',500.00,'2026-12-26 11:28:51.271','2026-12-26 11:28:51.271'),('cmy4cgvxl000dtuu4guw7b0h6','cmy4cgvxl000btuu40wufyk64','cmy49gupe0001tuvgg76kzijb',500.00,'2026-12-26 11:36:57.512','2026-12-26 11:36:57.512'),('cmy4cgvxm000etuu4i6qqjmpr','cmy4cgvxl000btuu40wufyk64','cmy4c88vi0009tuu4zqfra2xy',1000.00,'2026-12-26 11:36:57.512','2026-12-26 11:36:57.512'),('cmy4ch9a8000ituu4027r11ft','cmy4ch9a8000gtuu4k2aukkbk','cmy49gupe0001tuvgg76kzijb',500.00,'2026-12-26 11:37:14.816','2026-12-26 11:37:14.816'),('cmy4ch9a8000jtuu475bunbxj','cmy4ch9a8000gtuu4k2aukkbk','cmy4c88vi0009tuu4zqfra2xy',900.00,'2026-12-26 11:37:14.816','2026-12-26 11:37:14.816'),('cmy4crqqr0003tu18bcmkpbmp','cmy4crqqo0001tu185gn5dla7','cmy4c88vi0009tuu4zqfra2xy',1000.00,'2026-12-26 11:45:23.987','2026-12-26 11:45:23.987'),('cmy4dbfhm0003tuwodo76ahqd','cmy4dbfhj0001tuwoshacdf8o','cmy4c88vi0009tuu4zqfra2xy',1000.00,'2026-12-26 12:00:42.525','2026-12-26 12:00:42.525'),('cmy4dbfhn0004tuwoqoiiuu9g','cmy4dbfhj0001tuwoshacdf8o','cmy49gupe0001tuvgg76kzijb',400.00,'2026-12-26 12:00:42.525','2026-12-26 12:00:42.525');
/*!40000 ALTER TABLE `feestructuredetail` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `followup`
--

DROP TABLE IF EXISTS `followup`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `followup` (
  `id` varchar(30) NOT NULL,
  `enquiryId` varchar(30) NOT NULL,
  `dueAt` datetime(3) NOT NULL,
  `ownerLabel` varchar(120) NOT NULL,
  `notes` text NOT NULL,
  `outcome` varchar(500) DEFAULT NULL,
  `completedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `FollowUp_enquiryId_dueAt_idx` (`enquiryId`,`dueAt`),
  CONSTRAINT `FollowUp_enquiryId_fkey` FOREIGN KEY (`enquiryId`) REFERENCES `enquiry` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `followup`
--

LOCK TABLES `followup` WRITE;
/*!40000 ALTER TABLE `followup` DISABLE KEYS */;
/*!40000 ALTER TABLE `followup` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `goodsreceipt`
--

DROP TABLE IF EXISTS `goodsreceipt`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `goodsreceipt` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `grnNumber` varchar(40) NOT NULL,
  `purchaseOrderId` varchar(30) NOT NULL,
  `vendorId` varchar(30) NOT NULL,
  `storeId` varchar(30) NOT NULL,
  `vendorInvoiceNumber` varchar(100) NOT NULL,
  `invoiceDate` date NOT NULL,
  `receivedDate` date NOT NULL,
  `remarks` text DEFAULT NULL,
  `status` enum('DRAFT','POSTED') NOT NULL DEFAULT 'DRAFT',
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `postedById` varchar(30) DEFAULT NULL,
  `postedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `GoodsReceipt_schoolId_grnNumber_key` (`schoolId`,`grnNumber`),
  UNIQUE KEY `GoodsReceipt_schoolId_vendorId_vendorInvoiceNumber_key` (`schoolId`,`vendorId`,`vendorInvoiceNumber`),
  KEY `GoodsReceipt_schoolId_receivedDate_status_idx` (`schoolId`,`receivedDate`,`status`),
  KEY `GoodsReceipt_schoolId_purchaseOrderId_status_idx` (`schoolId`,`purchaseOrderId`,`status`),
  KEY `GoodsReceipt_purchaseOrderId_fkey` (`purchaseOrderId`),
  KEY `GoodsReceipt_vendorId_fkey` (`vendorId`),
  KEY `GoodsReceipt_storeId_fkey` (`storeId`),
  KEY `GoodsReceipt_createdById_fkey` (`createdById`),
  KEY `GoodsReceipt_postedById_fkey` (`postedById`),
  CONSTRAINT `GoodsReceipt_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `GoodsReceipt_postedById_fkey` FOREIGN KEY (`postedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `GoodsReceipt_purchaseOrderId_fkey` FOREIGN KEY (`purchaseOrderId`) REFERENCES `purchaseorder` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `GoodsReceipt_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `GoodsReceipt_storeId_fkey` FOREIGN KEY (`storeId`) REFERENCES `inventorystore` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `GoodsReceipt_vendorId_fkey` FOREIGN KEY (`vendorId`) REFERENCES `vendor` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `goodsreceipt`
--

LOCK TABLES `goodsreceipt` WRITE;
/*!40000 ALTER TABLE `goodsreceipt` DISABLE KEYS */;
/*!40000 ALTER TABLE `goodsreceipt` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `goodsreceiptitem`
--

DROP TABLE IF EXISTS `goodsreceiptitem`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `goodsreceiptitem` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `goodsReceiptId` varchar(30) NOT NULL,
  `purchaseOrderItemId` varchar(30) NOT NULL,
  `itemTypeSnapshot` enum('CONSUMABLE','FIXED_ASSET') NOT NULL,
  `receivedNow` decimal(12,3) NOT NULL,
  `acceptedQuantity` decimal(12,3) NOT NULL,
  `rejectedQuantity` decimal(12,3) NOT NULL,
  `rejectionReason` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `GoodsReceiptItem_goodsReceiptId_purchaseOrderItemId_key` (`goodsReceiptId`,`purchaseOrderItemId`),
  KEY `GoodsReceiptItem_schoolId_purchaseOrderItemId_idx` (`schoolId`,`purchaseOrderItemId`),
  KEY `GoodsReceiptItem_purchaseOrderItemId_fkey` (`purchaseOrderItemId`),
  CONSTRAINT `GoodsReceiptItem_goodsReceiptId_fkey` FOREIGN KEY (`goodsReceiptId`) REFERENCES `goodsreceipt` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `GoodsReceiptItem_purchaseOrderItemId_fkey` FOREIGN KEY (`purchaseOrderItemId`) REFERENCES `purchaseorderitem` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `GoodsReceiptItem_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `goodsreceiptitem`
--

LOCK TABLES `goodsreceiptitem` WRITE;
/*!40000 ALTER TABLE `goodsreceiptitem` DISABLE KEYS */;
/*!40000 ALTER TABLE `goodsreceiptitem` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `guardian`
--

DROP TABLE IF EXISTS `guardian`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `guardian` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `name` varchar(160) NOT NULL,
  `phone` varchar(40) DEFAULT NULL,
  `email` varchar(190) DEFAULT NULL,
  `relationship` varchar(80) DEFAULT NULL,
  `contactAllowed` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `Guardian_schoolId_name_idx` (`schoolId`,`name`),
  CONSTRAINT `Guardian_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `guardian`
--

LOCK TABLES `guardian` WRITE;
/*!40000 ALTER TABLE `guardian` DISABLE KEYS */;
INSERT INTO `guardian` VALUES ('cmy4efo800005tubsle226zph','cmy2ouzai0004tu74iezpieii','teest','3333333333','shiv@test11.com','Father',1,'2026-12-26 12:32:00.096','2026-12-26 12:32:00.096'),('cmy4efo9a0009tubsnp987pvt','cmy2ouzai0004tu74iezpieii','Nikhil Deshpande','9850044556','nikhil.deshpande@example.com','Father',1,'2026-12-26 12:32:00.143','2026-12-26 12:32:00.143'),('cmy4efoco000dtubswpf326wj','cmy2ouzai0004tu74iezpieii','Sandeep Joshi','9823011223','sandeep.joshi@example.com','Father',1,'2026-12-26 12:32:00.264','2026-12-26 12:32:00.264'),('cmy6y7c230003tuzogc1tv1b6','cmy2ouzai0004tu74iezpieii','test','3333333333',NULL,'Father',1,'2026-12-28 07:20:55.754','2026-12-28 07:20:55.754');
/*!40000 ALTER TABLE `guardian` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `interviewresult`
--

DROP TABLE IF EXISTS `interviewresult`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `interviewresult` (
  `id` varchar(30) NOT NULL,
  `applicationId` varchar(30) NOT NULL,
  `slotId` varchar(30) NOT NULL,
  `outcome` varchar(80) NOT NULL,
  `remarks` varchar(1000) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `InterviewResult_applicationId_slotId_key` (`applicationId`,`slotId`),
  KEY `InterviewResult_slotId_fkey` (`slotId`),
  CONSTRAINT `InterviewResult_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `InterviewResult_slotId_fkey` FOREIGN KEY (`slotId`) REFERENCES `interviewslot` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `interviewresult`
--

LOCK TABLES `interviewresult` WRITE;
/*!40000 ALTER TABLE `interviewresult` DISABLE KEYS */;
/*!40000 ALTER TABLE `interviewresult` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `interviewslot`
--

DROP TABLE IF EXISTS `interviewslot`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `interviewslot` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `classId` varchar(30) NOT NULL,
  `startsAt` datetime(3) NOT NULL,
  `capacity` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `InterviewSlot_schoolId_academicYearId_classId_startsAt_idx` (`schoolId`,`academicYearId`,`classId`,`startsAt`),
  KEY `InterviewSlot_academicYearId_fkey` (`academicYearId`),
  KEY `InterviewSlot_classId_fkey` (`classId`),
  CONSTRAINT `InterviewSlot_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InterviewSlot_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InterviewSlot_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `interviewslot`
--

LOCK TABLES `interviewslot` WRITE;
/*!40000 ALTER TABLE `interviewslot` DISABLE KEYS */;
/*!40000 ALTER TABLE `interviewslot` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventorycategory`
--

DROP TABLE IF EXISTS `inventorycategory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `inventorycategory` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `name` varchar(120) NOT NULL,
  `code` varchar(30) NOT NULL,
  `description` text DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `InventoryCategory_schoolId_code_key` (`schoolId`,`code`),
  KEY `InventoryCategory_schoolId_isActive_name_idx` (`schoolId`,`isActive`,`name`),
  KEY `InventoryCategory_createdById_fkey` (`createdById`),
  KEY `InventoryCategory_updatedById_fkey` (`updatedById`),
  CONSTRAINT `InventoryCategory_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryCategory_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryCategory_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventorycategory`
--

LOCK TABLES `inventorycategory` WRITE;
/*!40000 ALTER TABLE `inventorycategory` DISABLE KEYS */;
INSERT INTO `inventorycategory` VALUES ('cmy8ejsvo0001tuz85essqn50','cmy2ouzai0004tu74iezpieii','TEST1','01','TEST',1,'cmy2ouzpz0006tu7409zllgpx','2026-12-29 07:46:17.455',NULL,'2026-12-29 07:46:17.455');
/*!40000 ALTER TABLE `inventorycategory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventoryitem`
--

DROP TABLE IF EXISTS `inventoryitem`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `inventoryitem` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `name` varchar(160) NOT NULL,
  `code` varchar(40) NOT NULL,
  `categoryId` varchar(30) NOT NULL,
  `itemType` enum('CONSUMABLE','FIXED_ASSET') NOT NULL,
  `unitId` varchar(30) NOT NULL,
  `description` text DEFAULT NULL,
  `minimumStockLevel` decimal(12,3) DEFAULT NULL,
  `reorderLevel` decimal(12,3) DEFAULT NULL,
  `defaultStoreId` varchar(30) DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `InventoryItem_schoolId_code_key` (`schoolId`,`code`),
  KEY `InventoryItem_schoolId_categoryId_itemType_isActive_idx` (`schoolId`,`categoryId`,`itemType`,`isActive`),
  KEY `InventoryItem_schoolId_isActive_name_idx` (`schoolId`,`isActive`,`name`),
  KEY `InventoryItem_categoryId_fkey` (`categoryId`),
  KEY `InventoryItem_unitId_fkey` (`unitId`),
  KEY `InventoryItem_defaultStoreId_fkey` (`defaultStoreId`),
  KEY `InventoryItem_createdById_fkey` (`createdById`),
  KEY `InventoryItem_updatedById_fkey` (`updatedById`),
  CONSTRAINT `InventoryItem_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `inventorycategory` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryItem_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryItem_defaultStoreId_fkey` FOREIGN KEY (`defaultStoreId`) REFERENCES `inventorystore` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryItem_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryItem_unitId_fkey` FOREIGN KEY (`unitId`) REFERENCES `inventoryunit` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryItem_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventoryitem`
--

LOCK TABLES `inventoryitem` WRITE;
/*!40000 ALTER TABLE `inventoryitem` DISABLE KEYS */;
INSERT INTO `inventoryitem` VALUES ('cmy8elupu0005tuz8h1diq7ih','cmy2ouzai0004tu74iezpieii','LAPTOP','L01','cmy8ejsvo0001tuz85essqn50','FIXED_ASSET','cmy8el51q0003tuz8w6w74zdx','TEST',10.000,10.000,NULL,1,'cmy2ouzpz0006tu7409zllgpx','2026-12-29 07:47:53.154',NULL,'2026-12-29 07:47:53.154');
/*!40000 ALTER TABLE `inventoryitem` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventorystockledger`
--

DROP TABLE IF EXISTS `inventorystockledger`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `inventorystockledger` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `inventoryItemId` varchar(30) NOT NULL,
  `storeId` varchar(30) NOT NULL,
  `goodsReceiptItemId` varchar(30) NOT NULL,
  `quantity` decimal(12,3) NOT NULL,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `InventoryStockLedger_goodsReceiptItemId_key` (`goodsReceiptItemId`),
  KEY `InventoryStockLedger_stock_lookup_idx` (`schoolId`,`inventoryItemId`,`storeId`,`createdAt`),
  KEY `InventoryStockLedger_inventoryItemId_fkey` (`inventoryItemId`),
  KEY `InventoryStockLedger_storeId_fkey` (`storeId`),
  KEY `InventoryStockLedger_createdById_fkey` (`createdById`),
  CONSTRAINT `InventoryStockLedger_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryStockLedger_goodsReceiptItemId_fkey` FOREIGN KEY (`goodsReceiptItemId`) REFERENCES `goodsreceiptitem` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryStockLedger_inventoryItemId_fkey` FOREIGN KEY (`inventoryItemId`) REFERENCES `inventoryitem` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryStockLedger_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryStockLedger_storeId_fkey` FOREIGN KEY (`storeId`) REFERENCES `inventorystore` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventorystockledger`
--

LOCK TABLES `inventorystockledger` WRITE;
/*!40000 ALTER TABLE `inventorystockledger` DISABLE KEYS */;
/*!40000 ALTER TABLE `inventorystockledger` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventorystore`
--

DROP TABLE IF EXISTS `inventorystore`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `inventorystore` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `name` varchar(120) NOT NULL,
  `code` varchar(30) NOT NULL,
  `locationDescription` text DEFAULT NULL,
  `responsiblePerson` varchar(160) DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `InventoryStore_schoolId_code_key` (`schoolId`,`code`),
  KEY `InventoryStore_schoolId_isActive_name_idx` (`schoolId`,`isActive`,`name`),
  KEY `InventoryStore_createdById_fkey` (`createdById`),
  KEY `InventoryStore_updatedById_fkey` (`updatedById`),
  CONSTRAINT `InventoryStore_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryStore_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryStore_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventorystore`
--

LOCK TABLES `inventorystore` WRITE;
/*!40000 ALTER TABLE `inventorystore` DISABLE KEYS */;
/*!40000 ALTER TABLE `inventorystore` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventoryunit`
--

DROP TABLE IF EXISTS `inventoryunit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `inventoryunit` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `name` varchar(80) NOT NULL,
  `code` varchar(20) NOT NULL,
  `description` text DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `InventoryUnit_schoolId_code_key` (`schoolId`,`code`),
  KEY `InventoryUnit_schoolId_isActive_name_idx` (`schoolId`,`isActive`,`name`),
  KEY `InventoryUnit_createdById_fkey` (`createdById`),
  KEY `InventoryUnit_updatedById_fkey` (`updatedById`),
  CONSTRAINT `InventoryUnit_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryUnit_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `InventoryUnit_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventoryunit`
--

LOCK TABLES `inventoryunit` WRITE;
/*!40000 ALTER TABLE `inventoryunit` DISABLE KEYS */;
INSERT INTO `inventoryunit` VALUES ('cmy8el51q0003tuz8w6w74zdx','cmy2ouzai0004tu74iezpieii','UNIT 1','001','UNIT 01',1,'cmy2ouzpz0006tu7409zllgpx','2026-12-29 07:47:19.886',NULL,'2026-12-29 07:47:19.886');
/*!40000 ALTER TABLE `inventoryunit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `latefeesetup`
--

DROP TABLE IF EXISTS `latefeesetup`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `latefeesetup` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `classId` varchar(30) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `applicableFrom` date NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `activeKey` varchar(6) DEFAULT NULL,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `LateFeeSetup_schoolId_academicYearId_classId_activeKey_key` (`schoolId`,`academicYearId`,`classId`,`activeKey`),
  KEY `LateFeeSetup_schoolId_academicYearId_classId_isActive_idx` (`schoolId`,`academicYearId`,`classId`,`isActive`),
  KEY `LateFeeSetup_academicYearId_fkey` (`academicYearId`),
  KEY `LateFeeSetup_classId_fkey` (`classId`),
  KEY `LateFeeSetup_createdById_fkey` (`createdById`),
  KEY `LateFeeSetup_updatedById_fkey` (`updatedById`),
  CONSTRAINT `LateFeeSetup_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `LateFeeSetup_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `LateFeeSetup_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `LateFeeSetup_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `LateFeeSetup_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `latefeesetup`
--

LOCK TABLES `latefeesetup` WRITE;
/*!40000 ALTER TABLE `latefeesetup` DISABLE KEYS */;
INSERT INTO `latefeesetup` VALUES ('cmy7agedz0001tuoc7wzyhg37','cmy2ouzai0004tu74iezpieii','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw',200.00,'2026-12-28',1,'ACTIVE','cmy2ouzpz0006tu7409zllgpx','2026-12-28 13:03:54.068','cmy2ouzpz0006tu7409zllgpx','2026-12-28 13:28:58.797');
/*!40000 ALTER TABLE `latefeesetup` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `loginthrottle`
--

DROP TABLE IF EXISTS `loginthrottle`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `loginthrottle` (
  `keyHash` char(64) NOT NULL,
  `attempts` int(11) NOT NULL DEFAULT 0,
  `windowStartedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `blockedUntil` datetime(3) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`keyHash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `loginthrottle`
--

LOCK TABLES `loginthrottle` WRITE;
/*!40000 ALTER TABLE `loginthrottle` DISABLE KEYS */;
INSERT INTO `loginthrottle` VALUES ('55f3426ea52d962b7b113dcbb9fa1f2fe96dc4b4dba2d823c204a580c148d259',3,'2026-12-25 08:31:42.617',NULL,'2026-12-25 08:31:52.514');
/*!40000 ALTER TABLE `loginthrottle` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `parentguardianaccess`
--

DROP TABLE IF EXISTS `parentguardianaccess`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `parentguardianaccess` (
  `parentUserId` varchar(30) NOT NULL,
  `guardianId` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`parentUserId`,`guardianId`),
  KEY `ParentGuardianAccess_guardianId_idx` (`guardianId`),
  CONSTRAINT `ParentGuardianAccess_guardianId_fkey` FOREIGN KEY (`guardianId`) REFERENCES `guardian` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `ParentGuardianAccess_parentUserId_fkey` FOREIGN KEY (`parentUserId`) REFERENCES `presenteruser` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `parentguardianaccess`
--

LOCK TABLES `parentguardianaccess` WRITE;
/*!40000 ALTER TABLE `parentguardianaccess` DISABLE KEYS */;
/*!40000 ALTER TABLE `parentguardianaccess` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `paymentreversal`
--

DROP TABLE IF EXISTS `paymentreversal`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `paymentreversal` (
  `id` varchar(30) NOT NULL,
  `paymentId` varchar(30) NOT NULL,
  `reference` varchar(80) NOT NULL,
  `reason` varchar(1000) NOT NULL,
  `presenterId` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `PaymentReversal_paymentId_key` (`paymentId`),
  UNIQUE KEY `PaymentReversal_reference_key` (`reference`),
  KEY `PaymentReversal_presenterId_fkey` (`presenterId`),
  CONSTRAINT `PaymentReversal_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `demopayment` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PaymentReversal_presenterId_fkey` FOREIGN KEY (`presenterId`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paymentreversal`
--

LOCK TABLES `paymentreversal` WRITE;
/*!40000 ALTER TABLE `paymentreversal` DISABLE KEYS */;
/*!40000 ALTER TABLE `paymentreversal` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `presenteruser`
--

DROP TABLE IF EXISTS `presenteruser`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `presenteruser` (
  `id` varchar(30) NOT NULL,
  `setupKey` varchar(30) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `passwordHash` varchar(255) NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `credentialVersion` int(11) NOT NULL DEFAULT 1,
  `mustChangePassword` tinyint(1) NOT NULL DEFAULT 0,
  `role` enum('SUPER_ADMIN','SCHOOL_ADMIN','PARENT_STUDENT') NOT NULL DEFAULT 'SUPER_ADMIN',
  `schoolId` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `PresenterUser_username_key` (`username`),
  UNIQUE KEY `PresenterUser_setupKey_key` (`setupKey`),
  KEY `PresenterUser_schoolId_role_idx` (`schoolId`,`role`),
  CONSTRAINT `PresenterUser_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `presenteruser`
--

LOCK TABLES `presenteruser` WRITE;
/*!40000 ALTER TABLE `presenteruser` DISABLE KEYS */;
INSERT INTO `presenteruser` VALUES ('cmy2oqajq0000tu74keykd35r','primary','shiv','$2b$12$E3cWggxkRKfk.7a1AHRy6O/6X6oF5DWR9Aoa5QfNGeQoWpEIaxRL2',1,'2026-12-25 07:44:39.384','2026-12-25 07:44:39.384',1,0,'SUPER_ADMIN',NULL),('cmy2ouzpz0006tu7409zllgpx',NULL,'admin-firstschool-7660','$2b$12$fmd9cxd0uDZg6GK4WorCR.6kGAd9GWnFHLRtm3fFm8.U9nMEVPAi2',1,'2026-12-25 07:48:18.647','2026-12-25 07:51:51.441',4,0,'SCHOOL_ADMIN','cmy2ouzai0004tu74iezpieii');
/*!40000 ALTER TABLE `presenteruser` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchaseorder`
--

DROP TABLE IF EXISTS `purchaseorder`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `purchaseorder` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `poNumber` varchar(40) NOT NULL,
  `requisitionId` varchar(30) NOT NULL,
  `vendorId` varchar(30) NOT NULL,
  `deliveryStoreId` varchar(30) NOT NULL,
  `orderDate` date NOT NULL,
  `expectedDeliveryDate` date NOT NULL,
  `terms` text DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `subtotal` decimal(14,2) NOT NULL,
  `taxTotal` decimal(14,2) NOT NULL,
  `grandTotal` decimal(14,2) NOT NULL,
  `status` enum('DRAFT','SUBMITTED','APPROVED','REJECTED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  `submittedById` varchar(30) DEFAULT NULL,
  `submittedAt` datetime(3) DEFAULT NULL,
  `approvedById` varchar(30) DEFAULT NULL,
  `approvedAt` datetime(3) DEFAULT NULL,
  `rejectedById` varchar(30) DEFAULT NULL,
  `rejectedAt` datetime(3) DEFAULT NULL,
  `rejectionReason` text DEFAULT NULL,
  `cancelledById` varchar(30) DEFAULT NULL,
  `cancelledAt` datetime(3) DEFAULT NULL,
  `cancellationReason` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `PurchaseOrder_schoolId_poNumber_key` (`schoolId`,`poNumber`),
  KEY `PurchaseOrder_schoolId_orderDate_status_idx` (`schoolId`,`orderDate`,`status`),
  KEY `PurchaseOrder_schoolId_vendorId_status_idx` (`schoolId`,`vendorId`,`status`),
  KEY `PurchaseOrder_schoolId_requisitionId_status_idx` (`schoolId`,`requisitionId`,`status`),
  KEY `PurchaseOrder_requisitionId_fkey` (`requisitionId`),
  KEY `PurchaseOrder_vendorId_fkey` (`vendorId`),
  KEY `PurchaseOrder_deliveryStoreId_fkey` (`deliveryStoreId`),
  KEY `PurchaseOrder_createdById_fkey` (`createdById`),
  KEY `PurchaseOrder_updatedById_fkey` (`updatedById`),
  KEY `PurchaseOrder_submittedById_fkey` (`submittedById`),
  KEY `PurchaseOrder_approvedById_fkey` (`approvedById`),
  KEY `PurchaseOrder_rejectedById_fkey` (`rejectedById`),
  KEY `PurchaseOrder_cancelledById_fkey` (`cancelledById`),
  CONSTRAINT `PurchaseOrder_approvedById_fkey` FOREIGN KEY (`approvedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrder_cancelledById_fkey` FOREIGN KEY (`cancelledById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrder_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrder_deliveryStoreId_fkey` FOREIGN KEY (`deliveryStoreId`) REFERENCES `inventorystore` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrder_rejectedById_fkey` FOREIGN KEY (`rejectedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrder_requisitionId_fkey` FOREIGN KEY (`requisitionId`) REFERENCES `purchaserequisition` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrder_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrder_submittedById_fkey` FOREIGN KEY (`submittedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrder_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrder_vendorId_fkey` FOREIGN KEY (`vendorId`) REFERENCES `vendor` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchaseorder`
--

LOCK TABLES `purchaseorder` WRITE;
/*!40000 ALTER TABLE `purchaseorder` DISABLE KEYS */;
/*!40000 ALTER TABLE `purchaseorder` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchaseorderitem`
--

DROP TABLE IF EXISTS `purchaseorderitem`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `purchaseorderitem` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `purchaseOrderId` varchar(30) NOT NULL,
  `requisitionItemId` varchar(30) NOT NULL,
  `itemNameSnapshot` varchar(160) NOT NULL,
  `itemCodeSnapshot` varchar(40) NOT NULL,
  `unitNameSnapshot` varchar(80) NOT NULL,
  `unitCodeSnapshot` varchar(20) NOT NULL,
  `quantity` decimal(12,3) NOT NULL,
  `rate` decimal(12,2) NOT NULL,
  `taxPercent` decimal(5,2) NOT NULL,
  `subtotal` decimal(14,2) NOT NULL,
  `taxAmount` decimal(14,2) NOT NULL,
  `lineTotal` decimal(14,2) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `PurchaseOrderItem_purchaseOrderId_requisitionItemId_key` (`purchaseOrderId`,`requisitionItemId`),
  KEY `PurchaseOrderItem_schoolId_requisitionItemId_idx` (`schoolId`,`requisitionItemId`),
  KEY `PurchaseOrderItem_requisitionItemId_fkey` (`requisitionItemId`),
  CONSTRAINT `PurchaseOrderItem_purchaseOrderId_fkey` FOREIGN KEY (`purchaseOrderId`) REFERENCES `purchaseorder` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrderItem_requisitionItemId_fkey` FOREIGN KEY (`requisitionItemId`) REFERENCES `purchaserequisitionitem` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseOrderItem_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchaseorderitem`
--

LOCK TABLES `purchaseorderitem` WRITE;
/*!40000 ALTER TABLE `purchaseorderitem` DISABLE KEYS */;
/*!40000 ALTER TABLE `purchaseorderitem` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchaserequisition`
--

DROP TABLE IF EXISTS `purchaserequisition`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `purchaserequisition` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `requisitionNumber` varchar(40) NOT NULL,
  `requisitionDate` date NOT NULL,
  `departmentId` varchar(30) NOT NULL,
  `requestedById` varchar(30) NOT NULL,
  `requiredDate` date NOT NULL,
  `purpose` text NOT NULL,
  `academicYearId` varchar(30) DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `status` enum('DRAFT','SUBMITTED','APPROVED','REJECTED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  `submittedById` varchar(30) DEFAULT NULL,
  `submittedAt` datetime(3) DEFAULT NULL,
  `approvedById` varchar(30) DEFAULT NULL,
  `approvedAt` datetime(3) DEFAULT NULL,
  `rejectedById` varchar(30) DEFAULT NULL,
  `rejectedAt` datetime(3) DEFAULT NULL,
  `rejectionReason` text DEFAULT NULL,
  `cancelledById` varchar(30) DEFAULT NULL,
  `cancelledAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `PurchaseRequisition_schoolId_requisitionNumber_key` (`schoolId`,`requisitionNumber`),
  KEY `PurchaseRequisition_schoolId_requisitionDate_status_idx` (`schoolId`,`requisitionDate`,`status`),
  KEY `PurchaseRequisition_schoolId_departmentId_status_idx` (`schoolId`,`departmentId`,`status`),
  KEY `PurchaseRequisition_schoolId_requiredDate_idx` (`schoolId`,`requiredDate`),
  KEY `PurchaseRequisition_departmentId_fkey` (`departmentId`),
  KEY `PurchaseRequisition_academicYearId_fkey` (`academicYearId`),
  KEY `PurchaseRequisition_requestedById_fkey` (`requestedById`),
  KEY `PurchaseRequisition_createdById_fkey` (`createdById`),
  KEY `PurchaseRequisition_updatedById_fkey` (`updatedById`),
  KEY `PurchaseRequisition_submittedById_fkey` (`submittedById`),
  KEY `PurchaseRequisition_approvedById_fkey` (`approvedById`),
  KEY `PurchaseRequisition_rejectedById_fkey` (`rejectedById`),
  KEY `PurchaseRequisition_cancelledById_fkey` (`cancelledById`),
  CONSTRAINT `PurchaseRequisition_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisition_approvedById_fkey` FOREIGN KEY (`approvedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisition_cancelledById_fkey` FOREIGN KEY (`cancelledById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisition_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisition_departmentId_fkey` FOREIGN KEY (`departmentId`) REFERENCES `department` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisition_rejectedById_fkey` FOREIGN KEY (`rejectedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisition_requestedById_fkey` FOREIGN KEY (`requestedById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisition_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisition_submittedById_fkey` FOREIGN KEY (`submittedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisition_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchaserequisition`
--

LOCK TABLES `purchaserequisition` WRITE;
/*!40000 ALTER TABLE `purchaserequisition` DISABLE KEYS */;
INSERT INTO `purchaserequisition` VALUES ('cmy8ggcgv0005tur0oph8pd08','cmy2ouzai0004tu74iezpieii','PR-20261229-F328702B','2026-12-29','cmy8ge81m0001tur00ypwm1pl','cmy2ouzpz0006tu7409zllgpx','2026-12-29','test','cmy4bhe4g0007tu4onwy0lpiq','test','SUBMITTED','cmy2ouzpz0006tu7409zllgpx','2026-12-29 08:39:35.455',NULL,'2026-12-29 08:39:35.455','cmy2ouzpz0006tu7409zllgpx','2026-12-29 08:39:35.448',NULL,NULL,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `purchaserequisition` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchaserequisitionitem`
--

DROP TABLE IF EXISTS `purchaserequisitionitem`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `purchaserequisitionitem` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `requisitionId` varchar(30) NOT NULL,
  `itemId` varchar(30) NOT NULL,
  `unitId` varchar(30) NOT NULL,
  `itemNameSnapshot` varchar(160) NOT NULL,
  `itemCodeSnapshot` varchar(40) NOT NULL,
  `unitNameSnapshot` varchar(80) NOT NULL,
  `unitCodeSnapshot` varchar(20) NOT NULL,
  `quantity` decimal(12,3) NOT NULL,
  `note` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `PurchaseRequisitionItem_requisitionId_itemId_key` (`requisitionId`,`itemId`),
  KEY `PurchaseRequisitionItem_schoolId_itemId_idx` (`schoolId`,`itemId`),
  KEY `PurchaseRequisitionItem_itemId_fkey` (`itemId`),
  KEY `PurchaseRequisitionItem_unitId_fkey` (`unitId`),
  CONSTRAINT `PurchaseRequisitionItem_itemId_fkey` FOREIGN KEY (`itemId`) REFERENCES `inventoryitem` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisitionItem_requisitionId_fkey` FOREIGN KEY (`requisitionId`) REFERENCES `purchaserequisition` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisitionItem_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `PurchaseRequisitionItem_unitId_fkey` FOREIGN KEY (`unitId`) REFERENCES `inventoryunit` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchaserequisitionitem`
--

LOCK TABLES `purchaserequisitionitem` WRITE;
/*!40000 ALTER TABLE `purchaserequisitionitem` DISABLE KEYS */;
INSERT INTO `purchaserequisitionitem` VALUES ('cmy8ggcgw0007tur06gsmxbzs','cmy2ouzai0004tu74iezpieii','cmy8ggcgv0005tur0oph8pd08','cmy8elupu0005tuz8h1diq7ih','cmy8el51q0003tuz8w6w74zdx','LAPTOP','L01','UNIT 1','001',2.000,'11');
/*!40000 ALTER TABLE `purchaserequisitionitem` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `receipt`
--

DROP TABLE IF EXISTS `receipt`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `receipt` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `paymentId` varchar(30) NOT NULL,
  `number` varchar(80) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `demoLabel` varchar(20) NOT NULL DEFAULT 'DEMO',
  `issuedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Receipt_paymentId_key` (`paymentId`),
  UNIQUE KEY `Receipt_schoolId_number_key` (`schoolId`,`number`),
  KEY `Receipt_schoolId_issuedAt_idx` (`schoolId`,`issuedAt`),
  CONSTRAINT `Receipt_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `demopayment` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Receipt_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `receipt`
--

LOCK TABLES `receipt` WRITE;
/*!40000 ALTER TABLE `receipt` DISABLE KEYS */;
/*!40000 ALTER TABLE `receipt` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `school`
--

DROP TABLE IF EXISTS `school`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `school` (
  `id` varchar(30) NOT NULL,
  `slug` varchar(80) NOT NULL,
  `name` varchar(160) NOT NULL,
  `logoPath` varchar(500) DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `School_slug_key` (`slug`),
  KEY `School_isActive_idx` (`isActive`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `school`
--

LOCK TABLES `school` WRITE;
/*!40000 ALTER TABLE `school` DISABLE KEYS */;
INSERT INTO `school` VALUES ('cmy2ouzai0004tu74iezpieii','firstschool','schoolA',NULL,1,'2026-12-25 07:48:18.089','2026-12-25 07:48:18.089');
/*!40000 ALTER TABLE `school` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schoolclass`
--

DROP TABLE IF EXISTS `schoolclass`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `schoolclass` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `name` varchar(80) NOT NULL,
  `sortOrder` int(11) NOT NULL DEFAULT 0,
  `isArchived` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `SchoolClass_schoolId_name_key` (`schoolId`,`name`),
  UNIQUE KEY `SchoolClass_schoolId_id_key` (`schoolId`,`id`),
  KEY `SchoolClass_schoolId_isArchived_sortOrder_idx` (`schoolId`,`isArchived`,`sortOrder`),
  CONSTRAINT `SchoolClass_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schoolclass`
--

LOCK TABLES `schoolclass` WRITE;
/*!40000 ALTER TABLE `schoolclass` DISABLE KEYS */;
INSERT INTO `schoolclass` VALUES ('cmy4bhe53000btu4o2dgx86sw','cmy2ouzai0004tu74iezpieii','Nursery',0,0,'2026-12-26 11:09:21.495','2026-12-26 11:09:21.495'),('cmy4bhe82000rtu4o21x6y6ht','cmy2ouzai0004tu74iezpieii','LKG',0,0,'2026-12-26 11:09:21.601','2026-12-26 11:09:21.601'),('cmy4bhe9x0017tu4ozoddqasf','cmy2ouzai0004tu74iezpieii','UKG',0,0,'2026-12-26 11:09:21.669','2026-12-26 11:09:21.669'),('cmy4bheb9001ntu4oay9sx9di','cmy2ouzai0004tu74iezpieii','Class 1',0,0,'2026-12-26 11:09:21.717','2026-12-26 11:09:21.717'),('cmy4bhecu0027tu4oe86veh92','cmy2ouzai0004tu74iezpieii','Class 2',0,0,'2026-12-26 11:09:21.775','2026-12-26 11:09:21.775');
/*!40000 ALTER TABLE `schoolclass` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `section`
--

DROP TABLE IF EXISTS `section`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `section` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `classId` varchar(30) NOT NULL,
  `name` varchar(80) NOT NULL,
  `seatLimit` int(11) NOT NULL DEFAULT 0,
  `isArchived` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Section_classId_name_key` (`classId`,`name`),
  UNIQUE KEY `Section_schoolId_id_key` (`schoolId`,`id`),
  KEY `Section_schoolId_classId_isArchived_idx` (`schoolId`,`classId`,`isArchived`),
  CONSTRAINT `Section_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Section_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `section`
--

LOCK TABLES `section` WRITE;
/*!40000 ALTER TABLE `section` DISABLE KEYS */;
INSERT INTO `section` VALUES ('cmy4bhe65000ftu4oorq57d6o','cmy2ouzai0004tu74iezpieii','cmy4bhe53000btu4o2dgx86sw','A',0,0,'2026-12-26 11:09:21.534','2026-12-26 11:09:21.534'),('cmy4bhe6x000jtu4ovdvyeqbf','cmy2ouzai0004tu74iezpieii','cmy4bhe53000btu4o2dgx86sw','B',0,0,'2026-12-26 11:09:21.562','2026-12-26 11:09:21.562'),('cmy4bhe7l000ntu4ooesjk31e','cmy2ouzai0004tu74iezpieii','cmy4bhe53000btu4o2dgx86sw','C',0,0,'2026-12-26 11:09:21.585','2026-12-26 11:09:21.585'),('cmy4bhe8k000vtu4oalfcyud0','cmy2ouzai0004tu74iezpieii','cmy4bhe82000rtu4o21x6y6ht','A',0,0,'2026-12-26 11:09:21.620','2026-12-26 11:09:21.620'),('cmy4bhe95000ztu4osn29yfs2','cmy2ouzai0004tu74iezpieii','cmy4bhe82000rtu4o21x6y6ht','B',0,0,'2026-12-26 11:09:21.641','2026-12-26 11:09:21.641'),('cmy4bhe9k0013tu4om749msfb','cmy2ouzai0004tu74iezpieii','cmy4bhe82000rtu4o21x6y6ht','C',0,0,'2026-12-26 11:09:21.657','2026-12-26 11:09:21.657'),('cmy4bhea9001btu4of6v17nn8','cmy2ouzai0004tu74iezpieii','cmy4bhe9x0017tu4ozoddqasf','A',0,0,'2026-12-26 11:09:21.681','2026-12-26 11:09:21.681'),('cmy4bheam001ftu4on5yjg5xs','cmy2ouzai0004tu74iezpieii','cmy4bhe9x0017tu4ozoddqasf','B',0,0,'2026-12-26 11:09:21.694','2026-12-26 11:09:21.694'),('cmy4bheax001jtu4owkau6e3x','cmy2ouzai0004tu74iezpieii','cmy4bhe9x0017tu4ozoddqasf','C',0,0,'2026-12-26 11:09:21.705','2026-12-26 11:09:21.705'),('cmy4bhebq001rtu4o10shs9vr','cmy2ouzai0004tu74iezpieii','cmy4bheb9001ntu4oay9sx9di','A',0,0,'2026-12-26 11:09:21.735','2026-12-26 11:09:21.735'),('cmy4bhec1001vtu4oheaybuyc','cmy2ouzai0004tu74iezpieii','cmy4bheb9001ntu4oay9sx9di','B',0,0,'2026-12-26 11:09:21.745','2026-12-26 11:09:21.745'),('cmy4bhecc001ztu4o8vry5e4m','cmy2ouzai0004tu74iezpieii','cmy4bheb9001ntu4oay9sx9di','C',0,0,'2026-12-26 11:09:21.756','2026-12-26 11:09:21.756'),('cmy4bhecl0023tu4oh08d6hzp','cmy2ouzai0004tu74iezpieii','cmy4bheb9001ntu4oay9sx9di','D',0,0,'2026-12-26 11:09:21.765','2026-12-26 11:09:21.765'),('cmy4bhed6002btu4ol3p1nfmm','cmy2ouzai0004tu74iezpieii','cmy4bhecu0027tu4oe86veh92','A',0,0,'2026-12-26 11:09:21.786','2026-12-26 11:09:21.786'),('cmy4bhedg002ftu4o1uql2fii','cmy2ouzai0004tu74iezpieii','cmy4bhecu0027tu4oe86veh92','B',0,0,'2026-12-26 11:09:21.797','2026-12-26 11:09:21.797'),('cmy4bhedr002jtu4otk445dsg','cmy2ouzai0004tu74iezpieii','cmy4bhecu0027tu4oe86veh92','C',0,0,'2026-12-26 11:09:21.808','2026-12-26 11:09:21.808');
/*!40000 ALTER TABLE `section` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `snapshot`
--

DROP TABLE IF EXISTS `snapshot`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `snapshot` (
  `id` varchar(30) NOT NULL,
  `status` enum('PREPARING','READY','FAILED') NOT NULL DEFAULT 'PREPARING',
  `databasePath` varchar(500) NOT NULL,
  `filesManifest` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`filesManifest`)),
  `presenterId` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `completedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `Snapshot_presenterId_fkey` (`presenterId`),
  CONSTRAINT `Snapshot_presenterId_fkey` FOREIGN KEY (`presenterId`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `snapshot`
--

LOCK TABLES `snapshot` WRITE;
/*!40000 ALTER TABLE `snapshot` DISABLE KEYS */;
/*!40000 ALTER TABLE `snapshot` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student`
--

DROP TABLE IF EXISTS `student`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `student` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `applicationId` varchar(30) NOT NULL,
  `admissionNo` varchar(80) NOT NULL,
  `name` varchar(160) NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Student_applicationId_key` (`applicationId`),
  UNIQUE KEY `Student_schoolId_admissionNo_key` (`schoolId`,`admissionNo`),
  UNIQUE KEY `Student_schoolId_id_key` (`schoolId`,`id`),
  CONSTRAINT `Student_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Student_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student`
--

LOCK TABLES `student` WRITE;
/*!40000 ALTER TABLE `student` DISABLE KEYS */;
INSERT INTO `student` VALUES ('cmy4fmiku0001tuh47sj3mf79','cmy2ouzai0004tu74iezpieii','cmy4efo7i0003tubspy0xgw5r','APP-2026-010','test11 test11 test11',1,'2026-12-26 13:05:18.986'),('cmy7axwgv0001tu90gribclrb','cmy2ouzai0004tu74iezpieii','cmy6y7c0s0001tuzorc6wkwg6','APP-2026-011','sample1 sample1 sample1',1,'2026-12-28 13:17:30.654');
/*!40000 ALTER TABLE `student` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `studentfeeassignment`
--

DROP TABLE IF EXISTS `studentfeeassignment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studentfeeassignment` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `applicationId` varchar(30) NOT NULL,
  `studentId` varchar(30) NOT NULL,
  `feeStructureId` varchar(30) NOT NULL,
  `academicYearId` varchar(30) NOT NULL,
  `classId` varchar(30) NOT NULL,
  `paymentType` varchar(20) NOT NULL,
  `installmentFrequency` varchar(20) DEFAULT NULL,
  `totalAmount` decimal(12,2) NOT NULL,
  `feeSnapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`feeSnapshot`)),
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `StudentFeeAssignment_applicationId_key` (`applicationId`),
  KEY `StudentFeeAssignment_schoolId_academicYearId_classId_idx` (`schoolId`,`academicYearId`,`classId`),
  KEY `StudentFeeAssignment_studentId_idx` (`studentId`),
  KEY `StudentFeeAssignment_feeStructureId_idx` (`feeStructureId`),
  KEY `StudentFeeAssignment_academicYearId_fkey` (`academicYearId`),
  KEY `StudentFeeAssignment_classId_fkey` (`classId`),
  KEY `StudentFeeAssignment_createdById_fkey` (`createdById`),
  CONSTRAINT `StudentFeeAssignment_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academicyear` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `StudentFeeAssignment_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `StudentFeeAssignment_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `schoolclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `StudentFeeAssignment_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `StudentFeeAssignment_feeStructureId_fkey` FOREIGN KEY (`feeStructureId`) REFERENCES `feestructure` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `StudentFeeAssignment_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `StudentFeeAssignment_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `studentfeeassignment`
--

LOCK TABLES `studentfeeassignment` WRITE;
/*!40000 ALTER TABLE `studentfeeassignment` DISABLE KEYS */;
INSERT INTO `studentfeeassignment` VALUES ('cmy4fmilb0003tuh44z9bvrmx','cmy2ouzai0004tu74iezpieii','cmy4efo7i0003tubspy0xgw5r','cmy4fmiku0001tuh47sj3mf79','cmy4dbfhj0001tuwoshacdf8o','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw','INSTALLMENT','QUARTERLY',1400.00,'[{\"feeHeadId\":\"cmy49gupe0001tuvgg76kzijb\",\"name\":\"Admission Fee\",\"code\":\"AF\",\"amount\":400},{\"feeHeadId\":\"cmy4c88vi0009tuu4zqfra2xy\",\"name\":\"Tuition Fee\",\"code\":\"TUI\",\"amount\":1000}]','cmy2ouzpz0006tu7409zllgpx','2026-12-26 13:05:19.007'),('cmy7axwig0003tu90yheloy0n','cmy2ouzai0004tu74iezpieii','cmy6y7c0s0001tuzorc6wkwg6','cmy7axwgv0001tu90gribclrb','cmy4dbfhj0001tuwoshacdf8o','cmy4bhe4g0007tu4onwy0lpiq','cmy4bhe53000btu4o2dgx86sw','INSTALLMENT','MONTHLY',1400.00,'[{\"feeHeadId\":\"cmy49gupe0001tuvgg76kzijb\",\"name\":\"ADMISSION FEE\",\"code\":\"AF\",\"amount\":400},{\"feeHeadId\":\"cmy4c88vi0009tuu4zqfra2xy\",\"name\":\"TUITION FEE\",\"code\":\"TUI\",\"amount\":1000}]','cmy2ouzpz0006tu7409zllgpx','2026-12-28 13:17:30.712');
/*!40000 ALTER TABLE `studentfeeassignment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `studentfeeinstallment`
--

DROP TABLE IF EXISTS `studentfeeinstallment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studentfeeinstallment` (
  `id` varchar(30) NOT NULL,
  `assignmentId` varchar(30) NOT NULL,
  `installmentNumber` int(11) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `dueAt` date NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `paidAmount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `paidAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `StudentFeeInstallment_assignmentId_installmentNumber_key` (`assignmentId`,`installmentNumber`),
  KEY `StudentFeeInstallment_assignmentId_dueAt_idx` (`assignmentId`,`dueAt`),
  CONSTRAINT `StudentFeeInstallment_assignmentId_fkey` FOREIGN KEY (`assignmentId`) REFERENCES `studentfeeassignment` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `studentfeeinstallment`
--

LOCK TABLES `studentfeeinstallment` WRITE;
/*!40000 ALTER TABLE `studentfeeinstallment` DISABLE KEYS */;
INSERT INTO `studentfeeinstallment` VALUES ('cmy4fmilc0004tuh45jo92ykm','cmy4fmilb0003tuh44z9bvrmx',1,350.00,'2027-01-01','2026-12-26 13:05:19.007',350.00,'2026-12-26 13:56:25.799'),('cmy4fmilc0005tuh4g61m04by','cmy4fmilb0003tuh44z9bvrmx',2,350.00,'2027-04-01','2026-12-26 13:05:19.007',350.00,'2026-12-28 05:17:42.269'),('cmy4fmilc0006tuh4od9i8vga','cmy4fmilb0003tuh44z9bvrmx',3,350.00,'2027-07-01','2026-12-26 13:05:19.007',350.00,'2026-12-28 05:54:31.316'),('cmy4fmilc0007tuh42lrc8m8j','cmy4fmilb0003tuh44z9bvrmx',4,350.00,'2027-10-01','2026-12-26 13:05:19.007',0.00,NULL),('cmy7b58060000tux8c5wuzaji','cmy7axwig0003tu90yheloy0n',1,116.74,'2027-01-01','2026-12-28 13:23:12.198',116.74,'2026-12-28 13:26:17.436'),('cmy7b58070001tux8jqywlwwq','cmy7axwig0003tu90yheloy0n',2,116.66,'2027-02-01','2026-12-28 13:23:12.198',116.66,'2026-12-28 13:28:11.594'),('cmy7b58070002tux8k49tctmo','cmy7axwig0003tu90yheloy0n',3,116.66,'2027-03-01','2026-12-28 13:23:12.198',0.00,NULL),('cmy7b58070003tux8ugm9es6q','cmy7axwig0003tu90yheloy0n',4,116.66,'2027-04-01','2026-12-28 13:23:12.198',0.00,NULL),('cmy7b58070004tux8dfb2yjh8','cmy7axwig0003tu90yheloy0n',5,116.66,'2027-05-01','2026-12-28 13:23:12.198',0.00,NULL),('cmy7b58070005tux8tpkdy54z','cmy7axwig0003tu90yheloy0n',6,116.66,'2027-06-01','2026-12-28 13:23:12.198',0.00,NULL),('cmy7b58070006tux8jy41f9mw','cmy7axwig0003tu90yheloy0n',7,116.66,'2027-07-01','2026-12-28 13:23:12.198',0.00,NULL),('cmy7b58070007tux88gc819jv','cmy7axwig0003tu90yheloy0n',8,116.66,'2027-08-01','2026-12-28 13:23:12.198',0.00,NULL),('cmy7b58070008tux800kfth2x','cmy7axwig0003tu90yheloy0n',9,116.66,'2027-09-01','2026-12-28 13:23:12.198',0.00,NULL),('cmy7b58080009tux8lma2f09f','cmy7axwig0003tu90yheloy0n',10,116.66,'2027-10-01','2026-12-28 13:23:12.198',0.00,NULL),('cmy7b5808000atux8i38bsg5l','cmy7axwig0003tu90yheloy0n',11,116.66,'2027-11-01','2026-12-28 13:23:12.198',0.00,NULL),('cmy7b5808000btux8udpied0p','cmy7axwig0003tu90yheloy0n',12,116.66,'2027-12-01','2026-12-28 13:23:12.198',0.00,NULL);
/*!40000 ALTER TABLE `studentfeeinstallment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `studentguardian`
--

DROP TABLE IF EXISTS `studentguardian`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studentguardian` (
  `studentId` varchar(30) NOT NULL,
  `guardianId` varchar(30) NOT NULL,
  `relationship` varchar(80) DEFAULT NULL,
  `isPrimary` tinyint(1) NOT NULL DEFAULT 0,
  `contactAllowed` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`studentId`,`guardianId`),
  KEY `StudentGuardian_guardianId_idx` (`guardianId`),
  CONSTRAINT `StudentGuardian_guardianId_fkey` FOREIGN KEY (`guardianId`) REFERENCES `guardian` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `StudentGuardian_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `studentguardian`
--

LOCK TABLES `studentguardian` WRITE;
/*!40000 ALTER TABLE `studentguardian` DISABLE KEYS */;
/*!40000 ALTER TABLE `studentguardian` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vendor`
--

DROP TABLE IF EXISTS `vendor`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `vendor` (
  `id` varchar(30) NOT NULL,
  `schoolId` varchar(30) NOT NULL,
  `name` varchar(160) NOT NULL,
  `code` varchar(40) NOT NULL,
  `vendorType` enum('GOODS_SUPPLIER','SERVICE_PROVIDER','BOTH') NOT NULL,
  `contactPerson` varchar(160) DEFAULT NULL,
  `mobile` varchar(15) NOT NULL,
  `alternateMobile` varchar(15) DEFAULT NULL,
  `email` varchar(254) DEFAULT NULL,
  `addressLine1` varchar(240) NOT NULL,
  `addressLine2` varchar(240) DEFAULT NULL,
  `city` varchar(120) NOT NULL,
  `state` varchar(120) NOT NULL,
  `pinCode` varchar(6) NOT NULL,
  `country` varchar(100) NOT NULL DEFAULT 'India',
  `gstNumber` varchar(15) DEFAULT NULL,
  `panNumber` varchar(10) DEFAULT NULL,
  `website` varchar(300) DEFAULT NULL,
  `bankName` varchar(160) DEFAULT NULL,
  `bankAccountHolderName` varchar(160) DEFAULT NULL,
  `accountNumber` varchar(34) DEFAULT NULL,
  `ifscCode` varchar(11) DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdById` varchar(30) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedById` varchar(30) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Vendor_schoolId_code_key` (`schoolId`,`code`),
  KEY `Vendor_schoolId_vendorType_isActive_name_idx` (`schoolId`,`vendorType`,`isActive`,`name`),
  KEY `Vendor_schoolId_mobile_idx` (`schoolId`,`mobile`),
  KEY `Vendor_createdById_fkey` (`createdById`),
  KEY `Vendor_updatedById_fkey` (`updatedById`),
  CONSTRAINT `Vendor_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `presenteruser` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Vendor_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `school` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Vendor_updatedById_fkey` FOREIGN KEY (`updatedById`) REFERENCES `presenteruser` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vendor`
--

LOCK TABLES `vendor` WRITE;
/*!40000 ALTER TABLE `vendor` DISABLE KEYS */;
INSERT INTO `vendor` VALUES ('cmy8gfe4a0003tur0notn4xxr','cmy2ouzai0004tu74iezpieii','shiv','S01','GOODS_SUPPLIER','test person','9122223933','9333939933','shivkumarmadkar261@gmail.com','test','test','test','Maharashtra','431102','India',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'cmy2ouzpz0006tu7409zllgpx','2026-12-29 08:38:50.938',NULL,'2026-12-29 08:38:50.938');
/*!40000 ALTER TABLE `vendor` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `waitlistentry`
--

DROP TABLE IF EXISTS `waitlistentry`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `waitlistentry` (
  `id` varchar(30) NOT NULL,
  `applicationId` varchar(30) NOT NULL,
  `resumeStatus` enum('REGISTERED','APPROVED') NOT NULL,
  `position` int(11) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `releasedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `WaitlistEntry_applicationId_key` (`applicationId`),
  KEY `WaitlistEntry_position_releasedAt_idx` (`position`,`releasedAt`),
  CONSTRAINT `WaitlistEntry_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `application` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `waitlistentry`
--

LOCK TABLES `waitlistentry` WRITE;
/*!40000 ALTER TABLE `waitlistentry` DISABLE KEYS */;
/*!40000 ALTER TABLE `waitlistentry` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'powerstudent_demo'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-29 16:03:20
