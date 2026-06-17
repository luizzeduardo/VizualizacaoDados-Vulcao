import * as duckdb from 'https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.29.0/+esm';
import { setStatus } from './ui.js';

export async function initDuckDB() {
  setStatus('loading', 'Inicializando DuckDB-WASM...');
  const JSDELIVR_BUNDLES = duckdb.getJsDelivrBundles();
  const bundle = await duckdb.selectBundle(JSDELIVR_BUNDLES);

  // Usa um worker separado para evitar problemas de carregamento no navegador.
  const workerUrl = URL.createObjectURL(
    new Blob([`importScripts("${bundle.mainWorker}")`], { type: 'text/javascript' })
  );
  const worker = new Worker(workerUrl);
  const logger = new duckdb.ConsoleLogger();
  const db = new duckdb.AsyncDuckDB(logger, worker);
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
  URL.revokeObjectURL(workerUrl);
  const conn = await db.connect();
  setStatus('loading', 'DuckDB pronto. Carregando CSV...');
  return { db, conn };
}

export async function loadAndQuery(db, conn) {
  const csvResponse = await fetch('volcanoes.csv');
  if (!csvResponse.ok) throw new Error(`HTTP ${csvResponse.status}`);
  const csvBuffer = await csvResponse.arrayBuffer();
  await db.registerFileBuffer('volcanoes.csv', new Uint8Array(csvBuffer));

  setStatus('loading', 'Executando query SQL...');

  const query = `
    SELECT
      name,
      CASE
        WHEN type = 'Stratovolcano' THEN 'Stratovolcano'
        WHEN type = 'Shield'        THEN 'Shield'
        WHEN type = 'Caldera'       THEN 'Caldera'
        ELSE                             'Other'
      END AS type_normalized,
      CAST(elevation AS INTEGER) AS elevation,
      CAST(eruptions AS INTEGER) AS eruptions,
      country
    FROM read_csv_auto('volcanoes.csv', header=true)
    WHERE elevation > -5000
      AND eruptions > 0
    ORDER BY eruptions ASC
  `;

  const result = await conn.query(query);
  const rows = result.toArray().map(row => ({
    name:      row.name,
    type:      row.type_normalized,
    elevation: +row.elevation,
    eruptions: +row.eruptions,
    country:   row.country,
  }));

  setStatus('ready', `${rows.length} vulcões carregados via DuckDB`);
  return rows;
}
