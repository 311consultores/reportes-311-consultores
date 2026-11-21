-- Evolutivo 22: pagos pendientes de nomina. Solo AGREGA una columna vacia: no toca ningun dato existente.
ALTER TABLE `PayrollWeek` ADD COLUMN `pendingLog` TEXT NULL;
