import { getTableColumns, getTableName } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";

import { bodyMeasurements } from "../schema/body-measurement";
import { cohorts } from "../schema/cohort";
import { courseModules } from "../schema/course-module";
import { invitations } from "../schema/invitation";
import { mealEntries } from "../schema/meal-entry";
import { moduleResources } from "../schema/module-resource";
import {
  eatingPlanEnum,
  invitationStatusEnum,
  modulePhaseEnum,
  userRoleEnum,
  users,
  userStatusEnum,
} from "../schema";
import { notifications } from "../schema/notification";
import { userModuleProgress } from "../schema/user-module-progress";
import { weeklyAssessments } from "../schema/weekly-assessment";

describe("Cohort schema", () => {
  it("has the correct table name", () => {
    expect(getTableName(cohorts)).toBe("cohorts");
  });

  it("has all required columns", () => {
    const columns = getTableColumns(cohorts);
    const columnNames = Object.keys(columns);
    expect(columnNames).toEqual(
      expect.arrayContaining(["id", "name", "startDate", "isActive", "createdAt"]),
    );
    expect(columnNames).toHaveLength(5);
  });

  it("has UUID primary key", () => {
    const columns = getTableColumns(cohorts);
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.primary).toBe(true);
    expect(columns.id.hasDefault).toBe(true);
  });

  it("has correct field types", () => {
    const columns = getTableColumns(cohorts);
    expect(columns.name.columnType).toBe("PgVarchar");
    expect(columns.name.notNull).toBe(true);
    expect(columns.startDate.columnType).toBe("PgDateString");
    expect(columns.startDate.notNull).toBe(true);
    expect(columns.isActive.columnType).toBe("PgBoolean");
    expect(columns.isActive.notNull).toBe(true);
    expect(columns.isActive.hasDefault).toBe(true);
    expect(columns.createdAt.columnType).toBe("PgTimestamp");
    expect(columns.createdAt.notNull).toBe(true);
  });
});

describe("User schema", () => {
  it("has the correct table name", () => {
    expect(getTableName(users)).toBe("users");
  });

  it("has all required columns", () => {
    const columns = getTableColumns(users);
    const columnNames = Object.keys(columns);
    expect(columnNames).toEqual(
      expect.arrayContaining([
        "id",
        "email",
        "name",
        "emailVerified",
        "image",
        "passwordHash",
        "role",
        "eatingPlan",
        "enrolledAt",
        "status",
        "cohortId",
        "failedLoginAttempts",
        "lockedUntil",
        "createdAt",
        "updatedAt",
      ]),
    );
    expect(columnNames).toHaveLength(15);
  });

  it("has UUID primary key", () => {
    const columns = getTableColumns(users);
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.primary).toBe(true);
    expect(columns.id.hasDefault).toBe(true);
  });

  it("has unique email constraint", () => {
    const columns = getTableColumns(users);
    expect(columns.email.isUnique).toBe(true);
    expect(columns.email.notNull).toBe(true);
  });

  it("has correct field types and constraints", () => {
    const columns = getTableColumns(users);
    expect(columns.name.columnType).toBe("PgVarchar");
    expect(columns.name.notNull).toBe(true);
    expect(columns.role.columnType).toBe("PgEnumColumn");
    expect(columns.role.notNull).toBe(true);
    expect(columns.role.hasDefault).toBe(true);
    expect(columns.eatingPlan.columnType).toBe("PgEnumColumn");
    expect(columns.eatingPlan.hasDefault).toBe(true);
    expect(columns.enrolledAt.columnType).toBe("PgTimestamp");
    expect(columns.enrolledAt.notNull).toBe(false);
    expect(columns.status.columnType).toBe("PgEnumColumn");
    expect(columns.status.notNull).toBe(true);
    expect(columns.status.hasDefault).toBe(true);
    expect(columns.cohortId.columnType).toBe("PgUUID");
    expect(columns.cohortId.notNull).toBe(false);
  });

  it("has correct indexes", () => {
    const config = getTableConfig(users);
    const indexNames = config.indexes.map((idx) => idx.config.name);
    expect(indexNames).toContain("idx_user_email");
    expect(indexNames).toContain("idx_user_status");
    expect(indexNames).toContain("idx_user_cohort");
  });

  it("has foreign key to cohorts", () => {
    const config = getTableConfig(users);
    expect(config.foreignKeys).toHaveLength(1);
    const fk = config.foreignKeys[0];
    expect(fk.reference().foreignTable).toBe(cohorts);
  });

  it("has correct enum values", () => {
    expect(userRoleEnum.enumValues).toEqual(["user", "admin"]);
    expect(eatingPlanEnum.enumValues).toEqual(["3_2_1", "4_2_2", "3_3"]);
    expect(userStatusEnum.enumValues).toEqual(["invited", "active", "inactive"]);
  });
});

describe("Invitation schema", () => {
  it("has the correct table name", () => {
    expect(getTableName(invitations)).toBe("invitations");
  });

  it("has all required columns", () => {
    const columns = getTableColumns(invitations);
    const columnNames = Object.keys(columns);
    expect(columnNames).toEqual(
      expect.arrayContaining([
        "id",
        "email",
        "token",
        "invitedBy",
        "status",
        "expiresAt",
        "createdAt",
      ]),
    );
    expect(columnNames).toHaveLength(7);
  });

  it("has UUID primary key", () => {
    const columns = getTableColumns(invitations);
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.primary).toBe(true);
  });

  it("has unique token constraint", () => {
    const columns = getTableColumns(invitations);
    expect(columns.token.isUnique).toBe(true);
    expect(columns.token.notNull).toBe(true);
  });

  it("has foreign key to users (invited_by)", () => {
    const config = getTableConfig(invitations);
    expect(config.foreignKeys).toHaveLength(1);
    const fk = config.foreignKeys[0];
    expect(fk.reference().foreignTable).toBe(users);
  });

  it("has correct field types", () => {
    const columns = getTableColumns(invitations);
    expect(columns.email.columnType).toBe("PgVarchar");
    expect(columns.email.notNull).toBe(true);
    expect(columns.invitedBy.columnType).toBe("PgUUID");
    expect(columns.invitedBy.notNull).toBe(true);
    expect(columns.status.columnType).toBe("PgEnumColumn");
    expect(columns.status.notNull).toBe(true);
    expect(columns.status.hasDefault).toBe(true);
    expect(columns.expiresAt.columnType).toBe("PgTimestamp");
    expect(columns.expiresAt.notNull).toBe(true);
  });

  it("has correct invitation status enum values", () => {
    expect(invitationStatusEnum.enumValues).toEqual(["pending", "accepted", "expired"]);
  });
});

describe("WeeklyAssessment schema", () => {
  it("has the correct table name", () => {
    expect(getTableName(weeklyAssessments)).toBe("weekly_assessments");
  });

  it("has all required columns", () => {
    const columns = getTableColumns(weeklyAssessments);
    const columnNames = Object.keys(columns);
    expect(columnNames).toEqual(
      expect.arrayContaining([
        "id",
        "userId",
        "weekOf",
        "hunger",
        "energy",
        "cravings",
        "totalHec",
        "sleep",
        "mood",
        "skin",
        "digestion",
        "pain",
        "stressManagement",
        "totalVitality",
        "scenario",
        "createdAt",
        "updatedAt",
      ]),
    );
    expect(columnNames).toHaveLength(17);
  });

  it("has UUID primary key", () => {
    const columns = getTableColumns(weeklyAssessments);
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.primary).toBe(true);
  });

  it("has generated totalHec column", () => {
    const columns = getTableColumns(weeklyAssessments);
    expect(columns.totalHec.generated).toBeDefined();
    expect(columns.totalHec.generated?.type).toBe("always");
  });

  it("has generated totalVitality column", () => {
    const columns = getTableColumns(weeklyAssessments);
    expect(columns.totalVitality.generated).toBeDefined();
    expect(columns.totalVitality.generated?.type).toBe("always");
  });

  it("has correct integer fields for HEC scores (nullable)", () => {
    const columns = getTableColumns(weeklyAssessments);
    for (const col of ["hunger", "energy", "cravings"] as const) {
      expect(columns[col].columnType).toBe("PgInteger");
      expect(columns[col].notNull).toBe(false);
    }
  });

  it("has correct nullable vitality fields", () => {
    const columns = getTableColumns(weeklyAssessments);
    for (const col of [
      "sleep",
      "mood",
      "skin",
      "digestion",
      "pain",
      "stressManagement",
    ] as const) {
      expect(columns[col].columnType).toBe("PgInteger");
      expect(columns[col].notNull).toBe(false);
    }
  });

  it("has nullable scenario field with integer type", () => {
    const columns = getTableColumns(weeklyAssessments);
    expect(columns.scenario.columnType).toBe("PgInteger");
    expect(columns.scenario.notNull).toBe(false);
  });

  it("has unique index on (user_id, week_of)", () => {
    const config = getTableConfig(weeklyAssessments);
    const uniqueIdx = config.indexes.find(
      (idx) => idx.config.name === "idx_assessment_user_week",
    );
    expect(uniqueIdx).toBeDefined();
    expect(uniqueIdx?.config.unique).toBe(true);
  });

  it("has index on user_id", () => {
    const config = getTableConfig(weeklyAssessments);
    const idx = config.indexes.find(
      (idx) => idx.config.name === "idx_assessment_user",
    );
    expect(idx).toBeDefined();
  });

  it("has CHECK constraints for range validation", () => {
    const config = getTableConfig(weeklyAssessments);
    const checkNames = config.checks.map((c) => c.name);
    expect(checkNames).toContain("chk_hunger_range");
    expect(checkNames).toContain("chk_energy_range");
    expect(checkNames).toContain("chk_cravings_range");
    expect(checkNames).toContain("chk_sleep_range");
    expect(checkNames).toContain("chk_mood_range");
    expect(checkNames).toContain("chk_skin_range");
    expect(checkNames).toContain("chk_digestion_range");
    expect(checkNames).toContain("chk_pain_range");
    expect(checkNames).toContain("chk_stress_management_range");
    expect(checkNames).toContain("chk_scenario_range");
    expect(config.checks).toHaveLength(10);
  });

  it("has foreign key to users", () => {
    const config = getTableConfig(weeklyAssessments);
    expect(config.foreignKeys).toHaveLength(1);
    const fk = config.foreignKeys[0];
    expect(fk.reference().foreignTable).toBe(users);
  });
});

describe("BodyMeasurement schema", () => {
  it("has the correct table name", () => {
    expect(getTableName(bodyMeasurements)).toBe("body_measurements");
  });

  it("has all required columns", () => {
    const columns = getTableColumns(bodyMeasurements);
    const columnNames = Object.keys(columns);
    expect(columnNames).toEqual(
      expect.arrayContaining([
        "id",
        "userId",
        "weekOf",
        "weight",
        "bust",
        "waist",
        "hips",
        "chest",
        "upperArmLeft",
        "upperArmRight",
        "thighLeft",
        "thighRight",
        "totalInches",
        "createdAt",
        "updatedAt",
      ]),
    );
    expect(columnNames).toHaveLength(15);
  });

  it("has UUID primary key", () => {
    const columns = getTableColumns(bodyMeasurements);
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.primary).toBe(true);
  });

  it("has generated totalInches column", () => {
    const columns = getTableColumns(bodyMeasurements);
    expect(columns.totalInches.generated).toBeDefined();
    expect(columns.totalInches.generated?.type).toBe("always");
  });

  it("has decimal measurement fields (all nullable)", () => {
    const columns = getTableColumns(bodyMeasurements);
    const measurementFields = [
      "weight",
      "bust",
      "waist",
      "hips",
      "chest",
      "upperArmLeft",
      "upperArmRight",
      "thighLeft",
      "thighRight",
    ] as const;
    for (const col of measurementFields) {
      expect(columns[col].columnType).toBe("PgNumeric");
      expect(columns[col].notNull).toBe(false);
    }
  });

  it("has unique index on (user_id, week_of)", () => {
    const config = getTableConfig(bodyMeasurements);
    const uniqueIdx = config.indexes.find(
      (idx) => idx.config.name === "idx_measurement_user_week",
    );
    expect(uniqueIdx).toBeDefined();
    expect(uniqueIdx?.config.unique).toBe(true);
  });

  it("has index on user_id", () => {
    const config = getTableConfig(bodyMeasurements);
    const idx = config.indexes.find(
      (idx) => idx.config.name === "idx_measurement_user",
    );
    expect(idx).toBeDefined();
  });

  it("has foreign key to users", () => {
    const config = getTableConfig(bodyMeasurements);
    expect(config.foreignKeys).toHaveLength(1);
    const fk = config.foreignKeys[0];
    expect(fk.reference().foreignTable).toBe(users);
  });
});

describe("MealEntry schema", () => {
  it("has the correct table name", () => {
    expect(getTableName(mealEntries)).toBe("meal_entries");
  });

  it("has all required columns", () => {
    const columns = getTableColumns(mealEntries);
    const columnNames = Object.keys(columns);
    expect(columnNames).toEqual(
      expect.arrayContaining([
        "id",
        "userId",
        "date",
        "mealSlot",
        "protein",
        "greens",
        "fats",
        "starch",
        "hecHunger",
        "hecEnergy",
        "hecCravings",
        "notes",
        "createdAt",
        "updatedAt",
      ]),
    );
    expect(columnNames).toHaveLength(14);
  });

  it("has UUID primary key", () => {
    const columns = getTableColumns(mealEntries);
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.primary).toBe(true);
  });

  it("has correct boolean food columns with defaults", () => {
    const columns = getTableColumns(mealEntries);
    for (const col of ["protein", "greens", "fats", "starch"] as const) {
      expect(columns[col].columnType).toBe("PgBoolean");
      expect(columns[col].notNull).toBe(true);
      expect(columns[col].hasDefault).toBe(true);
    }
  });

  it("has nullable HEC fields", () => {
    const columns = getTableColumns(mealEntries);
    for (const col of ["hecHunger", "hecEnergy", "hecCravings"] as const) {
      expect(columns[col].columnType).toBe("PgInteger");
      expect(columns[col].notNull).toBe(false);
    }
  });

  it("has nullable notes text field", () => {
    const columns = getTableColumns(mealEntries);
    expect(columns.notes.columnType).toBe("PgText");
    expect(columns.notes.notNull).toBe(false);
  });

  it("has mealSlot as required integer", () => {
    const columns = getTableColumns(mealEntries);
    expect(columns.mealSlot.columnType).toBe("PgInteger");
    expect(columns.mealSlot.notNull).toBe(true);
  });

  it("has unique index on (user_id, date, meal_slot)", () => {
    const config = getTableConfig(mealEntries);
    const uniqueIdx = config.indexes.find(
      (idx) => idx.config.name === "idx_meal_user_date_slot",
    );
    expect(uniqueIdx).toBeDefined();
    expect(uniqueIdx?.config.unique).toBe(true);
  });

  it("has index on (user_id, date)", () => {
    const config = getTableConfig(mealEntries);
    const idx = config.indexes.find(
      (idx) => idx.config.name === "idx_meal_user_date",
    );
    expect(idx).toBeDefined();
  });

  it("has CHECK constraints for range validation", () => {
    const config = getTableConfig(mealEntries);
    const checkNames = config.checks.map((c) => c.name);
    expect(checkNames).toContain("chk_meal_slot_range");
    expect(checkNames).toContain("chk_hec_hunger_range");
    expect(checkNames).toContain("chk_hec_energy_range");
    expect(checkNames).toContain("chk_hec_cravings_range");
    expect(config.checks).toHaveLength(4);
  });

  it("has foreign key to users", () => {
    const config = getTableConfig(mealEntries);
    expect(config.foreignKeys).toHaveLength(1);
    const fk = config.foreignKeys[0];
    expect(fk.reference().foreignTable).toBe(users);
  });
});

describe("CourseModule schema", () => {
  it("has the correct table name", () => {
    expect(getTableName(courseModules)).toBe("course_modules");
  });

  it("has all required columns", () => {
    const columns = getTableColumns(courseModules);
    const columnNames = Object.keys(columns);
    expect(columnNames).toEqual(
      expect.arrayContaining([
        "id",
        "title",
        "description",
        "phase",
        "unlockDayOffset",
        "sortOrder",
        "contentBody",
        "videoEmbedCode",
        "isPublished",
        "createdAt",
        "updatedAt",
      ]),
    );
    expect(columnNames).toHaveLength(11);
  });

  it("has UUID primary key", () => {
    const columns = getTableColumns(courseModules);
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.primary).toBe(true);
    expect(columns.id.hasDefault).toBe(true);
  });

  it("has correct field types and constraints", () => {
    const columns = getTableColumns(courseModules);
    expect(columns.title.columnType).toBe("PgVarchar");
    expect(columns.title.notNull).toBe(true);
    expect(columns.description.columnType).toBe("PgText");
    expect(columns.description.notNull).toBe(false);
    expect(columns.phase.columnType).toBe("PgEnumColumn");
    expect(columns.phase.notNull).toBe(true);
    expect(columns.unlockDayOffset.columnType).toBe("PgInteger");
    expect(columns.unlockDayOffset.notNull).toBe(true);
    expect(columns.unlockDayOffset.hasDefault).toBe(true);
    expect(columns.sortOrder.columnType).toBe("PgInteger");
    expect(columns.sortOrder.notNull).toBe(true);
    expect(columns.contentBody.columnType).toBe("PgText");
    expect(columns.contentBody.notNull).toBe(false);
    expect(columns.videoEmbedCode.columnType).toBe("PgText");
    expect(columns.videoEmbedCode.notNull).toBe(false);
    expect(columns.isPublished.columnType).toBe("PgBoolean");
    expect(columns.isPublished.notNull).toBe(true);
    expect(columns.isPublished.hasDefault).toBe(true);
  });

  it("has correct enum values for module_phase", () => {
    expect(modulePhaseEnum.enumValues).toEqual(["prepare", "reboot"]);
  });

  it("has index on (phase, sort_order)", () => {
    const config = getTableConfig(courseModules);
    const idx = config.indexes.find(
      (idx) => idx.config.name === "idx_module_phase_sort",
    );
    expect(idx).toBeDefined();
  });

  it("allows module with no video (content_body only)", () => {
    const columns = getTableColumns(courseModules);
    expect(columns.videoEmbedCode.notNull).toBe(false);
    expect(columns.contentBody.notNull).toBe(false);
  });
});

describe("ModuleResource schema", () => {
  it("has the correct table name", () => {
    expect(getTableName(moduleResources)).toBe("module_resources");
  });

  it("has all required columns", () => {
    const columns = getTableColumns(moduleResources);
    const columnNames = Object.keys(columns);
    expect(columnNames).toEqual(
      expect.arrayContaining([
        "id",
        "moduleId",
        "title",
        "fileUrl",
        "fileType",
        "sortOrder",
        "createdAt",
      ]),
    );
    expect(columnNames).toHaveLength(7);
  });

  it("has UUID primary key", () => {
    const columns = getTableColumns(moduleResources);
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.primary).toBe(true);
    expect(columns.id.hasDefault).toBe(true);
  });

  it("has correct field types and constraints", () => {
    const columns = getTableColumns(moduleResources);
    expect(columns.moduleId.columnType).toBe("PgUUID");
    expect(columns.moduleId.notNull).toBe(true);
    expect(columns.title.columnType).toBe("PgVarchar");
    expect(columns.title.notNull).toBe(true);
    expect(columns.fileUrl.columnType).toBe("PgVarchar");
    expect(columns.fileUrl.notNull).toBe(true);
    expect(columns.fileType.columnType).toBe("PgVarchar");
    expect(columns.fileType.notNull).toBe(true);
    expect(columns.sortOrder.columnType).toBe("PgInteger");
    expect(columns.sortOrder.notNull).toBe(true);
    expect(columns.createdAt.columnType).toBe("PgTimestamp");
    expect(columns.createdAt.notNull).toBe(true);
  });

  it("has foreign key to course_modules with cascade delete", () => {
    const config = getTableConfig(moduleResources);
    expect(config.foreignKeys).toHaveLength(1);
    const fk = config.foreignKeys[0];
    expect(fk.reference().foreignTable).toBe(courseModules);
    expect(fk.onDelete).toBe("cascade");
  });

  it("has index on module_id", () => {
    const config = getTableConfig(moduleResources);
    const idx = config.indexes.find(
      (idx) => idx.config.name === "idx_resource_module",
    );
    expect(idx).toBeDefined();
  });
});

describe("UserModuleProgress schema", () => {
  it("has the correct table name", () => {
    expect(getTableName(userModuleProgress)).toBe("user_module_progress");
  });

  it("has all required columns", () => {
    const columns = getTableColumns(userModuleProgress);
    const columnNames = Object.keys(columns);
    expect(columnNames).toEqual(
      expect.arrayContaining([
        "id",
        "userId",
        "moduleId",
        "viewedAt",
        "completedAt",
      ]),
    );
    expect(columnNames).toHaveLength(5);
  });

  it("has UUID primary key", () => {
    const columns = getTableColumns(userModuleProgress);
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.primary).toBe(true);
    expect(columns.id.hasDefault).toBe(true);
  });

  it("has correct field types and constraints", () => {
    const columns = getTableColumns(userModuleProgress);
    expect(columns.userId.columnType).toBe("PgUUID");
    expect(columns.userId.notNull).toBe(true);
    expect(columns.moduleId.columnType).toBe("PgUUID");
    expect(columns.moduleId.notNull).toBe(true);
    expect(columns.viewedAt.columnType).toBe("PgTimestamp");
    expect(columns.viewedAt.notNull).toBe(false);
    expect(columns.completedAt.columnType).toBe("PgTimestamp");
    expect(columns.completedAt.notNull).toBe(false);
  });

  it("has unique index on (user_id, module_id)", () => {
    const config = getTableConfig(userModuleProgress);
    const uniqueIdx = config.indexes.find(
      (idx) => idx.config.name === "idx_progress_user_module",
    );
    expect(uniqueIdx).toBeDefined();
    expect(uniqueIdx?.config.unique).toBe(true);
  });

  it("has foreign key to users with cascade delete", () => {
    const config = getTableConfig(userModuleProgress);
    const userFk = config.foreignKeys.find(
      (fk) => fk.reference().foreignTable === users,
    );
    expect(userFk).toBeDefined();
    expect(userFk!.onDelete).toBe("cascade");
  });

  it("has foreign key to course_modules with cascade delete", () => {
    const config = getTableConfig(userModuleProgress);
    const moduleFk = config.foreignKeys.find(
      (fk) => fk.reference().foreignTable === courseModules,
    );
    expect(moduleFk).toBeDefined();
    expect(moduleFk!.onDelete).toBe("cascade");
  });

  it("has 2 foreign keys total", () => {
    const config = getTableConfig(userModuleProgress);
    expect(config.foreignKeys).toHaveLength(2);
  });
});

describe("Notification schema", () => {
  it("has the correct table name", () => {
    expect(getTableName(notifications)).toBe("notifications");
  });

  it("has all required columns", () => {
    const columns = getTableColumns(notifications);
    const columnNames = Object.keys(columns);
    expect(columnNames).toEqual(
      expect.arrayContaining([
        "id",
        "userId",
        "type",
        "title",
        "body",
        "isRead",
        "emailSent",
        "createdAt",
      ]),
    );
    expect(columnNames).toHaveLength(8);
  });

  it("has UUID primary key", () => {
    const columns = getTableColumns(notifications);
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.primary).toBe(true);
    expect(columns.id.hasDefault).toBe(true);
  });

  it("has correct field types and constraints", () => {
    const columns = getTableColumns(notifications);
    expect(columns.userId.columnType).toBe("PgUUID");
    expect(columns.userId.notNull).toBe(true);
    expect(columns.type.columnType).toBe("PgEnumColumn");
    expect(columns.type.notNull).toBe(true);
    expect(columns.title.columnType).toBe("PgVarchar");
    expect(columns.title.notNull).toBe(true);
    expect(columns.body.columnType).toBe("PgText");
    expect(columns.body.notNull).toBe(true);
    expect(columns.isRead.columnType).toBe("PgBoolean");
    expect(columns.isRead.notNull).toBe(true);
    expect(columns.isRead.hasDefault).toBe(true);
    expect(columns.emailSent.columnType).toBe("PgBoolean");
    expect(columns.emailSent.notNull).toBe(true);
    expect(columns.emailSent.hasDefault).toBe(true);
    expect(columns.createdAt.columnType).toBe("PgTimestamp");
    expect(columns.createdAt.notNull).toBe(true);
  });

  it("has correct indexes", () => {
    const config = getTableConfig(notifications);
    const indexNames = config.indexes.map((idx) => idx.config.name);
    expect(indexNames).toContain("idx_notification_user_unread");
    expect(indexNames).toContain("idx_notification_user");
    expect(config.indexes).toHaveLength(2);
  });

  it("has foreign key to users", () => {
    const config = getTableConfig(notifications);
    expect(config.foreignKeys).toHaveLength(1);
    const fk = config.foreignKeys[0];
    expect(fk.reference().foreignTable).toBe(users);
  });

  it("has correct notification type enum values", async () => {
    const schema = await import("../schema");
    expect(schema.notificationTypeEnum.enumValues).toEqual([
      "reminder",
      "module_unlock",
      "coach_message",
      "alert",
    ]);
  });
});

describe("Migration SQL validation", () => {
  it("migration file exists and contains all table definitions", async () => {
    const fs = await import("fs/promises");
    const path = await import("path");
    const migrationDir = path.join(process.cwd(), "drizzle");
    const files = await fs.readdir(migrationDir);
    const sqlFiles = files.filter((f: string) => f.endsWith(".sql"));
    expect(sqlFiles.length).toBeGreaterThan(0);

    const migrationSql = await fs.readFile(
      path.join(migrationDir, sqlFiles[0]),
      "utf-8",
    );

    // Verify all tables are present
    expect(migrationSql).toContain('CREATE TABLE "cohorts"');
    expect(migrationSql).toContain('CREATE TABLE "users"');
    expect(migrationSql).toContain('CREATE TABLE "invitations"');
    expect(migrationSql).toContain('CREATE TABLE "weekly_assessments"');
    expect(migrationSql).toContain('CREATE TABLE "body_measurements"');
    expect(migrationSql).toContain('CREATE TABLE "meal_entries"');

    // Verify enum types are created
    expect(migrationSql).toContain('CREATE TYPE "public"."user_role"');
    expect(migrationSql).toContain('CREATE TYPE "public"."eating_plan"');
    expect(migrationSql).toContain('CREATE TYPE "public"."user_status"');
    expect(migrationSql).toContain('CREATE TYPE "public"."invitation_status"');

    // Verify generated columns
    expect(migrationSql).toContain(
      '"total_hec" integer GENERATED ALWAYS AS ("hunger" + "energy" + "cravings") STORED',
    );
    expect(migrationSql).toContain('"total_vitality" integer GENERATED ALWAYS AS');
    expect(migrationSql).toContain('"total_inches" numeric(6, 1) GENERATED ALWAYS AS');

    // Verify indexes
    expect(migrationSql).toContain('CREATE INDEX "idx_user_email"');
    expect(migrationSql).toContain('CREATE INDEX "idx_user_status"');
    expect(migrationSql).toContain('CREATE INDEX "idx_user_cohort"');
    expect(migrationSql).toContain('CREATE UNIQUE INDEX "idx_assessment_user_week"');
    expect(migrationSql).toContain('CREATE INDEX "idx_assessment_user"');
    expect(migrationSql).toContain('CREATE UNIQUE INDEX "idx_measurement_user_week"');
    expect(migrationSql).toContain('CREATE INDEX "idx_measurement_user"');
    expect(migrationSql).toContain('CREATE UNIQUE INDEX "idx_meal_user_date_slot"');
    expect(migrationSql).toContain('CREATE INDEX "idx_meal_user_date"');

    // Verify foreign keys
    expect(migrationSql).toContain(
      'FOREIGN KEY ("cohort_id") REFERENCES "public"."cohorts"("id")',
    );
    expect(migrationSql).toContain(
      'FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id")',
    );
    expect(migrationSql).toContain('"body_measurements_user_id_users_id_fk"');
    expect(migrationSql).toContain('"meal_entries_user_id_users_id_fk"');
    expect(migrationSql).toContain('"weekly_assessments_user_id_users_id_fk"');

    // Verify CHECK constraints
    expect(migrationSql).toContain("chk_meal_slot_range");
    expect(migrationSql).toContain("chk_hunger_range");
    expect(migrationSql).toContain("chk_scenario_range");

    // Verify unique constraints
    expect(migrationSql).toContain('CONSTRAINT "users_email_unique" UNIQUE("email")');
    expect(migrationSql).toContain(
      'CONSTRAINT "invitations_token_unique" UNIQUE("token")',
    );
  });
});

describe("Course content migration SQL validation", () => {
  it("migration file contains all course content table definitions", async () => {
    const fs = await import("fs/promises");
    const path = await import("path");
    const migrationDir = path.join(process.cwd(), "drizzle");
    const files = await fs.readdir(migrationDir);
    const sqlFiles = files.filter((f: string) => f.endsWith(".sql")).sort();

    // Read all migration files to check for course content tables
    let allMigrationSql = "";
    for (const file of sqlFiles) {
      const sql = await fs.readFile(path.join(migrationDir, file), "utf-8");
      allMigrationSql += sql;
    }

    // Verify course content tables are present
    expect(allMigrationSql).toContain('CREATE TABLE "course_modules"');
    expect(allMigrationSql).toContain('CREATE TABLE "module_resources"');
    expect(allMigrationSql).toContain('CREATE TABLE "user_module_progress"');

    // Verify module_phase enum
    expect(allMigrationSql).toContain('CREATE TYPE "public"."module_phase"');

    // Verify course module indexes
    expect(allMigrationSql).toContain('CREATE INDEX "idx_module_phase_sort"');
    expect(allMigrationSql).toContain('CREATE INDEX "idx_resource_module"');
    expect(allMigrationSql).toContain('CREATE UNIQUE INDEX "idx_progress_user_module"');

    // Verify cascade delete foreign keys
    expect(allMigrationSql).toContain(
      'REFERENCES "public"."course_modules"("id") ON DELETE cascade',
    );
    expect(allMigrationSql).toContain(
      'REFERENCES "public"."users"("id") ON DELETE cascade',
    );
  });
});

describe("Schema barrel exports", () => {
  it("exports all entities from the index", async () => {
    const schema = await import("../schema");
    expect(schema.cohorts).toBeDefined();
    expect(schema.users).toBeDefined();
    expect(schema.invitations).toBeDefined();
    expect(schema.weeklyAssessments).toBeDefined();
    expect(schema.bodyMeasurements).toBeDefined();
    expect(schema.mealEntries).toBeDefined();
    expect(schema.courseModules).toBeDefined();
    expect(schema.moduleResources).toBeDefined();
    expect(schema.userModuleProgress).toBeDefined();
    expect(schema.notifications).toBeDefined();
  });

  it("exports all enum types", async () => {
    const schema = await import("../schema");
    expect(schema.userRoleEnum).toBeDefined();
    expect(schema.eatingPlanEnum).toBeDefined();
    expect(schema.userStatusEnum).toBeDefined();
    expect(schema.invitationStatusEnum).toBeDefined();
    expect(schema.modulePhaseEnum).toBeDefined();
    expect(schema.notificationTypeEnum).toBeDefined();
  });
});
