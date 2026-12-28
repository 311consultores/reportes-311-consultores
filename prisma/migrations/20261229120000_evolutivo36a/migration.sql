-- Evolutivo 36: vistas guardadas de las listas (filtros con nombre, personales de cada usuario).
-- Solo CREA una tabla nueva; no toca ningun dato existente.
CREATE TABLE `SavedView` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `path` VARCHAR(120) NOT NULL,
    `name` VARCHAR(60) NOT NULL,
    `query` VARCHAR(500) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `SavedView_userId_path_idx`(`userId`, `path`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `SavedView` ADD CONSTRAINT `SavedView_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
