-- Evolutivo 26: nuevo estatus CANCELADA para facturas y recibos (no toca ningún dato)
ALTER TABLE `Invoice` MODIFY `status` ENUM('ENVIADA', 'PAGADA', 'CANCELADA') NOT NULL DEFAULT 'ENVIADA';
