import { pgTable, text, jsonb } from "drizzle-orm/pg-core";
export const escapes = pgTable("escape_rooms", {
  code: text("code").primaryKey(),
  state: jsonb("state").notNull(),
});
