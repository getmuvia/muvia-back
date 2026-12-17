import { MigrationInterface, QueryRunner } from 'typeorm';

export class RoomDesignQuota1795042800000 implements MigrationInterface {
  async up(query: QueryRunner): Promise<void> {
    await query.query(`CREATE TABLE room_design_quota (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 usage_day date NOT NULL, used integer NOT NULL CHECK (used >= 0))`);
  }
  async down(query: QueryRunner): Promise<void> {
    await query.query('DROP TABLE room_design_quota');
  }
}
