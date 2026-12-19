-- Evolutivo 33: se elimina el módulo «Campañas Meta». Se borran sus dos tablas (cuentas publicitarias importadas y accesos); no se toca ningún otro dato.
DROP TABLE IF EXISTS `MetaAccess`;
DROP TABLE IF EXISTS `MetaAccount`;
