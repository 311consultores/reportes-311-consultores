-- Evolutivo 30: campos del tipo AD (título, descripción, botón y dominio) en publicaciones y tarjetas de carrusel. Solo agrega columnas; no toca datos.
ALTER TABLE `ReviewSlide` ADD COLUMN `adTitle` VARCHAR(191) NULL, ADD COLUMN `adDescription` VARCHAR(255) NULL, ADD COLUMN `adCta` VARCHAR(24) NULL, ADD COLUMN `adDomain` VARCHAR(191) NULL;
ALTER TABLE `ReviewAsset` ADD COLUMN `adTitle` VARCHAR(120) NULL, ADD COLUMN `adCta` VARCHAR(24) NULL;
