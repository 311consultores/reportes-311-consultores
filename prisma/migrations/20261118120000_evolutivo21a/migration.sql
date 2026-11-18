-- Evolutivo 21: frase fija por tarea y «Marcar como listo» en los comentarios.
-- Solo AGREGA columnas vacias (o con valor por defecto): no toca ningun dato existente.
ALTER TABLE `Task` ADD COLUMN `tipKind` VARCHAR(10) NULL,
    ADD COLUMN `tipText` VARCHAR(400) NULL,
    ADD COLUMN `tipUrl` VARCHAR(600) NULL;

ALTER TABLE `TaskMessage` ADD COLUMN `markable` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `doneAt` DATETIME(3) NULL,
    ADD COLUMN `doneById` VARCHAR(191) NULL;
