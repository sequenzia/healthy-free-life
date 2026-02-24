export {
  isModuleUnlocked,
  getUnlockDate,
  getUserEnrolledAt,
  listModulesWithStatus,
  getModuleById,
  getModuleDetail,
  recordModuleView,
  markModuleComplete,
  getCourseProgress,
} from "./queries";
export type {
  CourseModule,
  ModuleProgress,
  ModuleWithStatus,
  ModuleDetail,
  CourseProgress,
} from "./queries";
