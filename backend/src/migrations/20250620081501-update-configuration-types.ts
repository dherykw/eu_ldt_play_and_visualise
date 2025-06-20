import { QueryInterface } from 'sequelize';

export const up = async ({ context }: { context: QueryInterface }) => {
  await context.sequelize.query(`
      ALTER TABLE "source_configuration" 
        ALTER COLUMN "source_type_id" TYPE "public"."enum_source_type"
         USING "source_type_id"::"text"::"public"."enum_source_type"
    `);
  await context.sequelize.query(`
      ALTER TABLE "security_configuration" 
        ALTER COLUMN "security_type_id" TYPE "public"."enum_security_type"
         USING "security_type_id"::"text"::"public"."enum_security_type"
    `);
  await context.sequelize.query(`
      ALTER TABLE "assets_changes" 
        ALTER COLUMN "action" TYPE "public"."enum_action_type"
         USING "action"::"text"::"public"."enum_action_type"
    `);
  await context.sequelize.query(`
      ALTER TABLE "assets_lineages" 
        ALTER COLUMN "relation" TYPE "public"."enum_relation_type"
         USING "relation"::"text"::"public"."enum_relation_type"
    `);
};

export const down = async ({ context }: { context: QueryInterface }) => {
  await context.sequelize.query(`
      ALTER TABLE "source_configuration" 
        ALTER COLUMN "source_type_id" TYPE VARCHAR(255)
         USING "security_type_id"::"text"
    `);
  await context.sequelize.query(`
      ALTER TABLE "security_configuration" 
        ALTER COLUMN "security_type_id" TYPE VARCHAR(255)
         USING "security_type_id"::"text"
    `);
  await context.sequelize.query(`
      ALTER TABLE "assets_changes" 
        ALTER COLUMN "action" TYPE VARCHAR(255)
         USING "action"::"text"
    `);
  await context.sequelize.query(`
      ALTER TABLE "assets_lineages" 
        ALTER COLUMN "relation" TYPE VARCHAR(255)
         USING "relation"::"text"
    `);
};
