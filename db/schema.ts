import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";
export const attempts = sqliteTable("attempts", {
 seq: integer("seq").primaryKey({autoIncrement:true}), userId:text("user_id").notNull(), eventId:text("event_id").notNull(), body:text("body").notNull(), importedAt:text("imported_at")
}, t=>[uniqueIndex("attempt_user_event").on(t.userId,t.eventId)]);
export const favorites = sqliteTable("favorites", {
 userId:text("user_id").notNull(), wordId:text("word_id").notNull(), saved:integer("saved").notNull(), changedAt:text("changed_at").notNull(), operationId:text("operation_id").notNull()
}, t=>[uniqueIndex("favorite_user_word").on(t.userId,t.wordId)]);

// User self-report controls targeting; it never rewrites attempt scores.
export const mastery = sqliteTable("mastery", {
 userId:text("user_id").notNull(), wordId:text("word_id").notNull(), saved:integer("saved").notNull(), changedAt:text("changed_at").notNull(), operationId:text("operation_id").notNull()
}, t=>[uniqueIndex("mastery_user_word").on(t.userId,t.wordId)]);

// Leisure preferences are separate from learning evidence.
export const leisure = sqliteTable("leisure", {
 userId:text("user_id").notNull(), itemKey:text("item_key").notNull(), value:text("value").notNull(), changedAt:text("changed_at").notNull(), operationId:text("operation_id").notNull()
}, t=>[uniqueIndex("leisure_user_item").on(t.userId,t.itemKey)]);
