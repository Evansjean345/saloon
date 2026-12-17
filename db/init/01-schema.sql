-- Schéma de la base du salon.
-- Exécuté dans la base MYSQL_DATABASE au premier démarrage du conteneur,
-- et par `npm run db:reset` côté backend.

SET NAMES utf8mb4;

DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS slots;

-- Un créneau = un horaire de début (heure UTC = heure d'Abidjan) et une durée.
CREATE TABLE slots (
  id               INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  starts_at        DATETIME          NOT NULL,
  duration_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  created_at       TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_slots_starts_at (starts_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Une réservation occupe exactement un créneau.
-- La contrainte UNIQUE sur slot_id est la garantie anti double-réservation :
-- même si deux clients valident au même instant, MySQL n'en acceptera qu'un.
CREATE TABLE bookings (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slot_id        INT UNSIGNED NOT NULL,
  customer_name  VARCHAR(100) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bookings_slot (slot_id),
  KEY idx_bookings_email (customer_email),
  CONSTRAINT fk_bookings_slot FOREIGN KEY (slot_id) REFERENCES slots (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
