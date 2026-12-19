import { MigrationInterface, QueryRunner } from 'typeorm';

export class RoomProjects1795129200000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE room_projects (
        owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        market char(2) NOT NULL REFERENCES markets(code),
        name varchar(80) NOT NULL,
        revision varchar(32) NOT NULL,
        project jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (owner_id, market, name),
        CONSTRAINT "UQ_room_project_revision" UNIQUE (owner_id, market, revision)
      )
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE room_projects');
  }
}
