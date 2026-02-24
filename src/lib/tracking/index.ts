export {
  computeHecStatus,
  isValidMondayDate,
  isFutureWeek,
  validateAssessmentInput,
  upsertWeeklyAssessment,
  getWeeklyAssessmentHistory,
} from "./weekly-assessment";

export type {
  HecStatus,
  WeeklyAssessmentInput,
  ValidationError,
} from "./weekly-assessment";

export {
  validateMealEntry,
  upsertMealEntry,
  getMealsByDate,
  getMealsByDateRange,
  getMonthlySummary,
} from "./meal-queries";

export type {
  MealEntryInput,
  MealEntryRow,
  DaySummary,
} from "./meal-queries";

export {
  validateMeasurementInput,
  upsertBodyMeasurement,
  getBodyMeasurementHistory,
} from "./body-measurement";

export type {
  BodyMeasurementInput,
  BodyMeasurementResponse,
  ChangeFromPrevious,
  MeasurementValidationError,
  MeasurementValidationWarning,
  MeasurementValidationResult,
  UpsertResult,
  HistoryResult,
} from "./body-measurement";

export {
  isHecInCheck,
  isLosing,
  classifyScenario,
  countConsecutiveNonIdealWeeks,
  isPreparePhaseWeek,
  runAimDetection,
  SCENARIO_LABELS,
} from "./aim-detection";

export type {
  AimScenario,
  AimDetectionResult,
} from "./aim-detection";

export {
  getPlanRules,
  resolveEatingPlan,
  isMealCompliantWithPattern,
  calculateDailyCompliance,
  getCalendarColor,
  calculateWeeklyCompliance,
} from "./compliance";

export type {
  EatingPlan,
  MealPattern,
  MealComponents,
  DailyComplianceResult,
  WeeklyComplianceResult,
  CalendarColor,
  PlanRules,
} from "./compliance";

export { getDashboardData } from "./dashboard";

export type {
  DashboardData,
  CurrentScenario,
  LatestAssessment,
  HecTrendPoint,
  MeasurementTrendPoint,
  VitalityLatest,
  MealCompliance,
} from "./dashboard";
