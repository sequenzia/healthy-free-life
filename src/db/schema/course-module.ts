import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const modulePhaseEnum = pgEnum("module_phase", ["prepare", "reboot"]);

export const courseModules = pgTable(
  "course_modules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    phase: modulePhaseEnum("phase").notNull(),
    unlockDayOffset: integer("unlock_day_offset").notNull().default(0),
    sortOrder: integer("sort_order").notNull(),
    contentBody: text("content_body"),
    videoEmbedCode: text("video_embed_code"),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("idx_module_phase_sort").on(table.phase, table.sortOrder),
  ],
);
