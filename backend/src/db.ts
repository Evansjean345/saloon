import mysql from 'mysql2/promise';
import { config } from './config.js';

export const pool = mysql.createPool({
  ...config.db,
  connectionLimit: 10,
  // Les dates restent des chaînes : pas de conversion de fuseau côté Node.
  dateStrings: true,
});

// Les créneaux sont stockés en heure locale du salon (Abidjan = UTC+0) :
// on force la session en UTC pour que NOW() soit cohérent quel que soit le serveur.
pool.pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});
