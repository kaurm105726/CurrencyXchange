import { pgTable, serial, text, varchar, integer, decimal, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const roleEnum = pgEnum("role", ["admin", "user"]);

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 255 }).unique().notNull(),
  password: varchar("password", { length: 255 }).notNull(),
  role: roleEnum("role").default("user").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, created_at: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;

export const currenciesTable = pgTable("currencies", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 10 }).unique().notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  symbol: varchar("symbol", { length: 10 }).notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const insertCurrencySchema = createInsertSchema(currenciesTable).omit({ id: true, created_at: true });
export type InsertCurrency = z.infer<typeof insertCurrencySchema>;
export type Currency = typeof currenciesTable.$inferSelect;

export const exchangeRatesTable = pgTable("exchange_rates", {
  id: serial("id").primaryKey(),
  base_currency_code: varchar("base_currency_code", { length: 10 }).notNull().references(() => currenciesTable.code, { onDelete: "cascade" }),
  target_currency_code: varchar("target_currency_code", { length: 10 }).notNull().references(() => currenciesTable.code, { onDelete: "cascade" }),
  rate: decimal("rate", { precision: 20, scale: 10 }).notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});

export const insertExchangeRateSchema = createInsertSchema(exchangeRatesTable).omit({ id: true, updated_at: true });
export type InsertExchangeRate = z.infer<typeof insertExchangeRateSchema>;
export type ExchangeRate = typeof exchangeRatesTable.$inferSelect;

export const conversionsTable = pgTable("conversions", {
  id: serial("id").primaryKey(),
  user_id: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  from_currency: varchar("from_currency", { length: 10 }).notNull(),
  to_currency: varchar("to_currency", { length: 10 }).notNull(),
  amount: decimal("amount", { precision: 20, scale: 4 }).notNull(),
  result: decimal("result", { precision: 20, scale: 4 }).notNull(),
  rate_used: decimal("rate_used", { precision: 20, scale: 10 }).notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const insertConversionSchema = createInsertSchema(conversionsTable).omit({ id: true, created_at: true });
export type InsertConversion = z.infer<typeof insertConversionSchema>;
export type Conversion = typeof conversionsTable.$inferSelect;

export const securityLogsTable = pgTable("security_logs", {
  id: serial("id").primaryKey(),
  event_type: varchar("event_type", { length: 50 }).notNull(),
  ip_address: varchar("ip_address", { length: 45 }),
  method: varchar("method", { length: 10 }),
  path: varchar("path", { length: 255 }),
  status_code: integer("status_code"),
  user_id: integer("user_id"),
  username: varchar("username", { length: 255 }),
  detail: text("detail"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
