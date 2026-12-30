-- Evolutivo 39: notas por publicación, y copy con autoguardado e historial. Solo agrega; no borra ni cambia datos.
-- 1) Un comentario ahora puede ser de tipo NOTA (además de COPY y ART)
ALTER TABLE `ReviewComment` MODIFY `target` ENUM('COPY', 'ART', 'NOTE') NOT NULL;

-- 2) La versión anterior del copy recuerda en qué ronda se guardó
ALTER TABLE `ReviewCopyVersion` ADD COLUMN `round` INTEGER NULL;

-- 3) Historial de ediciones del copy (autoguardado)
CREATE TABLE `ReviewCopyEdit` (
    `id` VARCHAR(191) NOT NULL,
    `slideId` VARCHAR(191) NOT NULL,
    `text` TEXT NOT NULL,
    `authorId` VARCHAR(191) NULL,
    `authorName` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ReviewCopyEdit_slideId_idx`(`slideId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ReviewCopyEdit` ADD CONSTRAINT `ReviewCopyEdit_slideId_fkey` FOREIGN KEY (`slideId`) REFERENCES `ReviewSlide`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
