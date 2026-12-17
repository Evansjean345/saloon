import { runSqlFiles } from './sql.js';

// reset : recrée les tables (efface tout) puis insère les créneaux de démo.
// seed  : ajoute les créneaux des 14 prochains jours sans rien effacer (idempotent).
const command = process.argv[2];
const files = { reset: ['01-schema.sql', '02-seed.sql'], seed: ['02-seed.sql'] }[command ?? ''];

if (!files) {
  console.error('Usage : tsx scripts/db.ts <reset|seed>');
  process.exit(1);
}

const database = process.env.DB_NAME ?? 'salon';
await runSqlFiles(database, files);
console.log(`Base "${database}" : ${command} terminé.`);
