-- Evolutivo 28: acceso del cliente a las revisiones con codigo, abonos de facturas, mensajes de cumpleanos y Changelog.
-- Solo AGREGA columnas y tablas (y permite que un comentario no tenga usuario): no borra ni modifica datos existentes.

-- Revisiones: codigo de 4 numeros y clave larga para los enlaces directos (se generan al abrir Revisiones; las ya publicadas tambien)
ALTER TABLE `Review` ADD COLUMN `accessCode` VARCHAR(4) NULL,
    ADD COLUMN `accessToken` VARCHAR(64) NULL,
    ADD COLUMN `reviewerName` VARCHAR(191) NULL,
    ADD COLUMN `reviewerEmail` VARCHAR(191) NULL;
CREATE UNIQUE INDEX `Review_accessToken_key` ON `Review`(`accessToken`);
CREATE INDEX `Review_accessCode_idx` ON `Review`(`accessCode`);

-- Comentarios del cliente que entra con codigo (no tiene usuario)
ALTER TABLE `ReviewComment` DROP FOREIGN KEY `ReviewComment_authorId_fkey`;
ALTER TABLE `ReviewComment` MODIFY `authorId` VARCHAR(191) NULL, ADD COLUMN `authorName` VARCHAR(191) NULL;
ALTER TABLE `ReviewComment` ADD CONSTRAINT `ReviewComment_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Intentos fallidos de codigo (bloqueo temporal)
CREATE TABLE `ReviewAccessAttempt` (
    `id` VARCHAR(191) NOT NULL,
    `ip` VARCHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `ReviewAccessAttempt_ip_createdAt_idx`(`ip`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Abonos de facturas
CREATE TABLE `InvoicePayment` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `account` ENUM('CAJA_CHICA', 'TRIADA', 'JOHNNY_EFECTIVO', 'JOHNNY_TRANS', 'YISUS_EFECTIVO', 'YISUS_TRANS') NOT NULL,
    `collectedOn` DATE NOT NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `voidedAt` DATETIME(3) NULL,
    `voidedById` VARCHAR(191) NULL,
    `voidReason` TEXT NULL,
    INDEX `InvoicePayment_invoiceId_idx`(`invoiceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `InvoicePayment` ADD CONSTRAINT `InvoicePayment_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `Invoice`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `InvoicePayment` ADD CONSTRAINT `InvoicePayment_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `LedgerEntry` ADD COLUMN `paymentId` VARCHAR(191) NULL;
CREATE INDEX `LedgerEntry_paymentId_idx` ON `LedgerEntry`(`paymentId`);
ALTER TABLE `LedgerEntry` ADD CONSTRAINT `LedgerEntry_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `InvoicePayment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Mensajes de cumpleanos
CREATE TABLE `BirthdayMessage` (
    `id` VARCHAR(191) NOT NULL,
    `toUserId` VARCHAR(191) NOT NULL,
    `fromUserId` VARCHAR(191) NOT NULL,
    `year` INTEGER NOT NULL,
    `body` VARCHAR(280) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `BirthdayMessage_toUserId_year_idx`(`toUserId`, `year`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `BirthdayMessage` ADD CONSTRAINT `BirthdayMessage_toUserId_fkey` FOREIGN KEY (`toUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `BirthdayMessage` ADD CONSTRAINT `BirthdayMessage_fromUserId_fkey` FOREIGN KEY (`fromUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Changelog: ultima vez que cada persona lo abrio
ALTER TABLE `User` ADD COLUMN `changelogSeenAt` DATETIME(3) NULL;
