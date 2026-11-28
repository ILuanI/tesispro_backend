import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Mensajes de texto consecutivos de un mismo remitente que esperan en la cola se atienden
 * en un solo turno: el primero (cabeza) lleva el turno y los siguientes quedan 'merged'.
 */
export class WhatsAppMessageGrouping1795800000003 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(`
      ALTER TABLE whatsapp_event
        DROP CONSTRAINT whatsapp_event_state_check,
        ADD CONSTRAINT whatsapp_event_state_check
          CHECK (state IN ('pending','processing','done','failed','skipped','merged')),
        ADD COLUMN merged_into bigint REFERENCES whatsapp_event(id),
        ADD CONSTRAINT whatsapp_event_merged_check
          CHECK ((state = 'merged') = (merged_into IS NOT NULL))
    `);
    await runner.query('CREATE INDEX whatsapp_event_merged_into ON whatsapp_event(merged_into) WHERE merged_into IS NOT NULL');
  }

  async down(runner: QueryRunner) {
    await runner.query('DROP INDEX whatsapp_event_merged_into');
    await runner.query(`UPDATE whatsapp_event SET state='done' WHERE state='merged'`);
    await runner.query(`
      ALTER TABLE whatsapp_event
        DROP CONSTRAINT whatsapp_event_merged_check,
        DROP COLUMN merged_into,
        DROP CONSTRAINT whatsapp_event_state_check,
        ADD CONSTRAINT whatsapp_event_state_check
          CHECK (state IN ('pending','processing','done','failed','skipped'))
    `);
  }
}
