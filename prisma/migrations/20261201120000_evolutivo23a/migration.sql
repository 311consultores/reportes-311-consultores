-- Evolutivo 23 (etapa 1 del nuevo panel de Revisiones para clientes): interruptor del piloto por cliente.
-- Solo AGREGA una columna con valor por defecto (apagada): no toca ningun dato existente.
ALTER TABLE `Client` ADD COLUMN `newReviewUx` BOOLEAN NOT NULL DEFAULT false;
