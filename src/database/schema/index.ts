import {
  sqliteTable,
  text,
  integer,
  real,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { relations, sql } from "drizzle-orm";

export const userRoleEnum = ["SUPER_ADMIN", "ADMIN", "CONTENT_MANAGER", "STUDENT"] as const;
export type UserRole = (typeof userRoleEnum)[number];

export const subscriptionStatusEnum = ["INACTIVE", "ACTIVE", "EXPIRED", "REVOKED"] as const;
export type SubscriptionStatus = (typeof subscriptionStatusEnum)[number];

export const activationCodeStatusEnum = ["AVAILABLE", "REDEEMED", "REVOKED", "EXPIRED"] as const;
export type ActivationCodeStatus = (typeof activationCodeStatusEnum)[number];

export const contentStatusEnum = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type ContentStatus = (typeof contentStatusEnum)[number];

export const questionSourceEnum = [
  "OFFICIAL_PAST_QUESTION",
  "ADMIN_CREATED",
  "AI_GENERATED_PRACTICE",
] as const;
export type QuestionSource = (typeof questionSourceEnum)[number];

export const difficultyEnum = ["EASY", "MEDIUM", "HARD"] as const;
export type Difficulty = (typeof difficultyEnum)[number];

export const questionUsageEnum = ["PRACTICE", "EXAM", "BOTH"] as const;
export type QuestionUsage = (typeof questionUsageEnum)[number];

export const examAttemptStatusEnum = [
  "IN_PROGRESS",
  "SUBMITTED",
  "AUTO_SUBMITTED",
  "EXPIRED",
] as const;
export type ExamAttemptStatus = (typeof examAttemptStatusEnum)[number];

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    firstName: text("first_name"),
    lastName: text("last_name"),
    imageUrl: text("image_url"),
    role: text("role", { enum: userRoleEnum }).notNull().default("STUDENT"),
    facultyId: text("faculty_id").references(() => faculties.id),
    departmentId: text("department_id").references(() => departments.id),
    levelId: text("level_id").references(() => academicLevels.id),
    onboardingCompleted: integer("onboarding_completed", { mode: "boolean" })
      .notNull()
      .default(false),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    index("users_role_idx").on(table.role),
    index("users_faculty_idx").on(table.facultyId),
    index("users_department_idx").on(table.departmentId),
  ]
);

export const faculties = sqliteTable("faculties", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull(),
  description: text("description"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
}, (table) => [
  uniqueIndex("faculties_code_idx").on(table.code),
]);

export const departments = sqliteTable(
  "departments",
  {
    id: text("id").primaryKey(),
    facultyId: text("faculty_id")
      .notNull()
      .references(() => faculties.id),
    name: text("name").notNull(),
    code: text("code").notNull(),
    description: text("description"),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("departments_code_idx").on(table.code),
    index("departments_faculty_idx").on(table.facultyId),
  ]
);

export const academicLevels = sqliteTable("academic_levels", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull(),
  order: integer("order").notNull().default(1),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const academicSessions = sqliteTable("academic_sessions", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  startDate: integer("start_date", { mode: "timestamp" }),
  endDate: integer("end_date", { mode: "timestamp" }),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const semesters = sqliteTable(
  "semesters",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => academicSessions.id),
    name: text("name").notNull(),
    code: text("code").notNull(),
    startDate: integer("start_date", { mode: "timestamp" }),
    endDate: integer("end_date", { mode: "timestamp" }),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(false),
    priceNaira: integer("price_naira").notNull().default(6000),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("semesters_session_idx").on(table.sessionId),
    index("semesters_active_idx").on(table.isActive),
  ]
);

export const courses = sqliteTable(
  "courses",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    creditUnits: integer("credit_units"),
    facultyId: text("faculty_id").references(() => faculties.id),
    departmentId: text("department_id").references(() => departments.id),
    levelId: text("level_id").references(() => academicLevels.id),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    status: text("status", { enum: contentStatusEnum })
      .notNull()
      .default("PUBLISHED"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("courses_code_idx").on(table.code),
    index("courses_faculty_idx").on(table.facultyId),
    index("courses_department_idx").on(table.departmentId),
    index("courses_level_idx").on(table.levelId),
    index("courses_status_idx").on(table.status),
  ]
);

export const courseAssignments = sqliteTable(
  "course_assignments",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id),
    semesterId: text("semester_id")
      .notNull()
      .references(() => semesters.id),
    departmentId: text("department_id").references(() => departments.id),
    levelId: text("level_id").references(() => academicLevels.id),
    isRequired: integer("is_required", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("course_assignments_course_idx").on(table.courseId),
    index("course_assignments_semester_idx").on(table.semesterId),
  ]
);

export const topics = sqliteTable(
  "topics",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id),
    title: text("title").notNull(),
    slug: text("slug").notNull().default(""),
    order: integer("order").notNull().default(1),
    description: text("description"),
    estimatedMinutes: integer("estimated_minutes"),
    status: text("status", { enum: contentStatusEnum })
      .notNull()
      .default("DRAFT"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("topics_course_idx").on(table.courseId),
    index("topics_status_idx").on(table.status),
  ]
);

export const learningMaterials = sqliteTable(
  "learning_materials",
  {
    id: text("id").primaryKey(),
    topicId: text("topic_id")
      .notNull()
      .references(() => topics.id),
    title: text("title").notNull(),
    content: text("content").notNull(),
    contentFormat: text("content_format").notNull().default("markdown"),
    version: integer("version").notNull().default(1),
    status: text("status", { enum: contentStatusEnum })
      .notNull()
      .default("DRAFT"),
    publishedAt: integer("published_at", { mode: "timestamp" }),
    createdBy: text("created_by").references(() => users.id),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("learning_materials_topic_idx").on(table.topicId),
    index("learning_materials_status_idx").on(table.status),
  ]
);

export const topicProgress = sqliteTable(
  "topic_progress",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    topicId: text("topic_id")
      .notNull()
      .references(() => topics.id),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id),
    openedAt: integer("opened_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    isCompleted: integer("is_completed", { mode: "boolean" })
      .notNull()
      .default(false),
    lastAccessedAt: integer("last_accessed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("topic_progress_user_topic_idx").on(table.userId, table.topicId),
    index("topic_progress_user_idx").on(table.userId),
    index("topic_progress_course_idx").on(table.courseId),
  ]
);

export const questions = sqliteTable(
  "questions",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id").references(() => courses.id),
    topicId: text("topic_id").references(() => topics.id),
    questionText: text("question_text").notNull(),
    explanation: text("explanation"),
    difficulty: text("difficulty", { enum: difficultyEnum }).default("MEDIUM"),
    source: text("source", { enum: questionSourceEnum })
      .notNull()
      .default("ADMIN_CREATED"),
    /** PRACTICE = topic quiz only; EXAM = exam pool only; BOTH = either. */
    usage: text("usage", { enum: questionUsageEnum })
      .notNull()
      .default("PRACTICE"),
    sourceYear: integer("source_year"),
    sourceReference: text("source_reference"),
    status: text("status", { enum: contentStatusEnum })
      .notNull()
      .default("DRAFT"),
    createdBy: text("created_by").references(() => users.id),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("questions_course_idx").on(table.courseId),
    index("questions_topic_idx").on(table.topicId),
    index("questions_status_idx").on(table.status),
    index("questions_source_idx").on(table.source),
    index("questions_usage_idx").on(table.usage),
  ]
);

export const questionOptions = sqliteTable(
  "question_options",
  {
    id: text("id").primaryKey(),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    optionText: text("option_text").notNull(),
    isCorrect: integer("is_correct", { mode: "boolean" }).notNull().default(false),
    order: integer("order").notNull().default(1),
  },
  (table) => [
    index("question_options_question_idx").on(table.questionId),
  ]
);

export const questionAttempts = sqliteTable(
  "question_attempts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    courseId: text("course_id").references(() => courses.id),
    topicId: text("topic_id").references(() => topics.id),
    totalQuestions: integer("total_questions").notNull(),
    correctCount: integer("correct_count").notNull().default(0),
    incorrectCount: integer("incorrect_count").notNull().default(0),
    unansweredCount: integer("unanswered_count").notNull().default(0),
    score: real("score").notNull().default(0),
    percentage: real("percentage").notNull().default(0),
    timeSpentSeconds: integer("time_spent_seconds"),
    startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
    submittedAt: integer("submitted_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("question_attempts_user_idx").on(table.userId),
    index("question_attempts_topic_idx").on(table.topicId),
    index("question_attempts_course_idx").on(table.courseId),
  ]
);

export const questionAttemptAnswers = sqliteTable(
  "question_attempt_answers",
  {
    id: text("id").primaryKey(),
    attemptId: text("attempt_id")
      .notNull()
      .references(() => questionAttempts.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id),
    selectedOptionId: text("selected_option_id").references(() => questionOptions.id),
    isCorrect: integer("is_correct", { mode: "boolean" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("question_attempt_answers_attempt_idx").on(table.attemptId),
  ]
);

export const examinations = sqliteTable(
  "examinations",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    courseId: text("course_id").references(() => courses.id),
    semesterId: text("semester_id").references(() => semesters.id),
    instructions: text("instructions"),
    durationMinutes: integer("duration_minutes").notNull(),
    totalQuestions: integer("total_questions").notNull(),
    passingScore: real("passing_score"),
    availableFrom: integer("available_from", { mode: "timestamp" }),
    availableUntil: integer("available_until", { mode: "timestamp" }),
    /** 0 = unlimited attempts. */
    maxAttempts: integer("max_attempts").default(1),
    /**
     * When true, each attempt draws totalQuestions at random from the course
     * exam pool (usage EXAM|BOTH) instead of the fixed examination_questions list.
     */
    drawFromPool: integer("draw_from_pool", { mode: "boolean" })
      .notNull()
      .default(false),
    status: text("status", { enum: contentStatusEnum })
      .notNull()
      .default("DRAFT"),
    createdBy: text("created_by").references(() => users.id),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("examinations_course_idx").on(table.courseId),
    index("examinations_semester_idx").on(table.semesterId),
    index("examinations_status_idx").on(table.status),
  ]
);

export const examinationQuestions = sqliteTable(
  "examination_questions",
  {
    id: text("id").primaryKey(),
    examinationId: text("examination_id")
      .notNull()
      .references(() => examinations.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id),
    order: integer("order").notNull().default(1),
  },
  (table) => [
    uniqueIndex("exam_questions_unique_idx").on(
      table.examinationId,
      table.questionId
    ),
    index("examination_questions_exam_idx").on(table.examinationId),
  ]
);

export const examinationAttempts = sqliteTable(
  "examination_attempts",
  {
    id: text("id").primaryKey(),
    examinationId: text("examination_id")
      .notNull()
      .references(() => examinations.id),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    status: text("status", { enum: examAttemptStatusEnum })
      .notNull()
      .default("IN_PROGRESS"),
    startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
    deadlineAt: integer("deadline_at", { mode: "timestamp" }).notNull(),
    submittedAt: integer("submitted_at", { mode: "timestamp" }),
    totalQuestions: integer("total_questions").notNull(),
    correctCount: integer("correct_count").default(0),
    incorrectCount: integer("incorrect_count").default(0),
    unansweredCount: integer("unanswered_count").default(0),
    score: real("score").default(0),
    percentage: real("percentage").default(0),
    timeSpentSeconds: integer("time_spent_seconds"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("examination_attempts_exam_idx").on(table.examinationId),
    index("examination_attempts_user_idx").on(table.userId),
    index("examination_attempts_status_idx").on(table.status),
  ]
);

export const examinationAttemptQuestions = sqliteTable(
  "examination_attempt_questions",
  {
    id: text("id").primaryKey(),
    attemptId: text("attempt_id")
      .notNull()
      .references(() => examinationAttempts.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id),
    position: integer("position").notNull(),
    /** JSON array of option ids in display order for this attempt. */
    optionOrder: text("option_order").notNull(),
  },
  (table) => [
    uniqueIndex("exam_attempt_questions_unique_idx").on(
      table.attemptId,
      table.questionId
    ),
    index("exam_attempt_questions_attempt_idx").on(table.attemptId),
  ]
);

export const examinationAttemptAnswers = sqliteTable(
  "examination_attempt_answers",
  {
    id: text("id").primaryKey(),
    attemptId: text("attempt_id")
      .notNull()
      .references(() => examinationAttempts.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id),
    selectedOptionId: text("selected_option_id").references(() => questionOptions.id),
    isCorrect: integer("is_correct", { mode: "boolean" }),
    answeredAt: integer("answered_at", { mode: "timestamp" }),
  },
  (table) => [
    uniqueIndex("exam_attempt_answers_unique_idx").on(
      table.attemptId,
      table.questionId
    ),
    index("examination_attempt_answers_attempt_idx").on(table.attemptId),
  ]
);

export const activationCodes = sqliteTable(
  "activation_codes",
  {
    id: text("id").primaryKey(),
    codeHash: text("code_hash").notNull(),
    codePrefix: text("code_prefix").notNull(),
    semesterId: text("semester_id")
      .notNull()
      .references(() => semesters.id),
    status: text("status", { enum: activationCodeStatusEnum })
      .notNull()
      .default("AVAILABLE"),
    redeemedBy: text("redeemed_by").references(() => users.id),
    redeemedAt: integer("redeemed_at", { mode: "timestamp" }),
    createdBy: text("created_by").references(() => users.id),
    batchId: text("batch_id"),
    notes: text("notes"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("activation_codes_hash_idx").on(table.codeHash),
    index("activation_codes_semester_idx").on(table.semesterId),
    index("activation_codes_status_idx").on(table.status),
    index("activation_codes_prefix_idx").on(table.codePrefix),
  ]
);

export const subscriptions = sqliteTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    semesterId: text("semester_id")
      .notNull()
      .references(() => semesters.id),
    status: text("status", { enum: subscriptionStatusEnum })
      .notNull()
      .default("INACTIVE"),
    activationCodeId: text("activation_code_id").references(
      () => activationCodes.id
    ),
    activatedAt: integer("activated_at", { mode: "timestamp" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }),
    revokedAt: integer("revoked_at", { mode: "timestamp" }),
    revokedBy: text("revoked_by").references(() => users.id),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("subscriptions_user_semester_idx").on(
      table.userId,
      table.semesterId
    ),
    index("subscriptions_user_idx").on(table.userId),
    index("subscriptions_status_idx").on(table.status),
    index("subscriptions_semester_idx").on(table.semesterId),
  ]
);

export const paymentRecords = sqliteTable(
  "payment_records",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id),
    semesterId: text("semester_id").references(() => semesters.id),
    amountNaira: integer("amount_naira").notNull(),
    provider: text("provider"),
    providerReference: text("provider_reference"),
    status: text("status").notNull().default("PENDING"),
    metadata: text("metadata"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("payment_records_user_idx").on(table.userId),
    index("payment_records_status_idx").on(table.status),
  ]
);

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id").references(() => users.id),
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    details: text("details"),
    ipAddress: text("ip_address"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("audit_logs_actor_idx").on(table.actorId),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_created_idx").on(table.createdAt),
  ]
);

export const announcements = sqliteTable("announcements", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  targetRole: text("target_role"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  startsAt: integer("starts_at", { mode: "timestamp" }),
  endsAt: integer("ends_at", { mode: "timestamp" }),
  createdBy: text("created_by").references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const systemSettings = sqliteTable("system_settings", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

/**
 * Shared rate-limit counters (Turso-backed so serverless instances share state).
 * resetAt is unix epoch milliseconds.
 */
export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: integer("reset_at").notNull(),
});

// Relations (simplified for space)
export const usersRelations = relations(users, ({ one, many }) => ({
  faculty: one(faculties, { fields: [users.facultyId], references: [faculties.id] }),
  department: one(departments, { fields: [users.departmentId], references: [departments.id] }),
  level: one(academicLevels, { fields: [users.levelId], references: [academicLevels.id] }),
  subscriptions: many(subscriptions),
}));

export const facultiesRelations = relations(faculties, ({ many }) => ({
  departments: many(departments),
  courses: many(courses),
}));

export const departmentsRelations = relations(departments, ({ one }) => ({
  faculty: one(faculties, { fields: [departments.facultyId], references: [faculties.id] }),
}));

export const coursesRelations = relations(courses, ({ one, many }) => ({
  faculty: one(faculties, { fields: [courses.facultyId], references: [faculties.id] }),
  department: one(departments, { fields: [courses.departmentId], references: [departments.id] }),
  topics: many(topics),
}));

export const topicsRelations = relations(topics, ({ one, many }) => ({
  course: one(courses, { fields: [topics.courseId], references: [courses.id] }),
  materials: many(learningMaterials),
  questions: many(questions),
}));

export const questionsRelations = relations(questions, ({ one, many }) => ({
  options: many(questionOptions),
  course: one(courses, { fields: [questions.courseId], references: [courses.id] }),
  topic: one(topics, { fields: [questions.topicId], references: [topics.id] }),
}));

export const questionOptionsRelations = relations(questionOptions, ({ one }) => ({
  question: one(questions, { fields: [questionOptions.questionId], references: [questions.id] }),
}));

export const semestersRelations = relations(semesters, ({ one, many }) => ({
  session: one(academicSessions, { fields: [semesters.sessionId], references: [academicSessions.id] }),
  activationCodes: many(activationCodes),
  subscriptions: many(subscriptions),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, { fields: [subscriptions.userId], references: [users.id] }),
  semester: one(semesters, { fields: [subscriptions.semesterId], references: [semesters.id] }),
}));
