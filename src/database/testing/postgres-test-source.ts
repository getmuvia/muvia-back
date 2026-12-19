import type { PGlite } from '@electric-sql/pglite';
import { EventEmitter } from 'node:events';
import { DataSource } from 'typeorm';
import { PostgresDriver } from 'typeorm/driver/postgres/PostgresDriver';

export class PostgresTestSource extends DataSource {
  async connectTo(db: PGlite): Promise<void> {
    await this.buildMetadatas();
    const client = Object.assign(new EventEmitter(), {
      query: async (sql: string, parameters?: unknown[]) => {
        const result = await db.query(sql, parameters);
        return {
          rows: result.rows,
          rowCount: result.affectedRows,
          command: sql.trim().split(/\s+/)[0].toUpperCase(),
        };
      },
    });
    (this.driver as PostgresDriver).obtainMasterConnection = () =>
      Promise.resolve([client, () => undefined]);
    Object.assign(this, { isInitialized: true });
  }
}
