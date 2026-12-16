-- Evolutivo 31: medidas del arte de los anuncios (AD). Solo agrega columnas; el arte que ya existe queda como 1:1 (SQUARE).
ALTER TABLE `ReviewAsset` ADD COLUMN `format` VARCHAR(10) NOT NULL DEFAULT 'SQUARE';
ALTER TABLE `ReviewComment` ADD COLUMN `artFormat` VARCHAR(10) NULL;
