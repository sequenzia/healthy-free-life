# Metabolic Reboot PRD

**Version**: 1.0
**Date**: 2026-02-22
**Status**: Draft
**Spec Type**: New Product
**Spec Depth**: Full Technical Documentation
**Description**: An interactive web application for the Metabolic Reboot coaching program that digitizes course materials, tracking tools, and coaching workflows. Replaces PDF guides and spreadsheet trackers with a modern, responsive platform featuring smart health insights and administrative tools.

---

## 1. Executive Summary

Metabolic Reboot is a digital coaching platform for the Healthy Free Life wellness program. It transforms the existing PDF-and-spreadsheet-based Metabolic Reboot course into an interactive web application where users track their health metrics (HEC scores, body measurements, vitality indicators, and daily meals), receive automated coaching insights based on the AIM process, and access time-gated course content. Coaches gain visibility into user progress through an admin dashboard with cohort analytics and automated alerts.

## 2. Problem Statement

### 2.1 The Problem

The Metabolic Reboot program teaches women to become "metabolic detectives" — tracking health indicators, investigating patterns, and modifying their eating plans based on data. Currently, this data-intensive process relies on static PDF guides and spreadsheet trackers, creating friction at every step of the user journey.

### 2.2 Current State

- **Content delivery**: Mixed approach — live coaching sessions, pre-recorded content hosted on membership.io (formerly Searchie.io), and PDF materials distributed via email
- **Tracking**: Users manually fill out PDF-based spreadsheet trackers for HEC scores, body measurements, vitality scores, and meal compliance
- **Coaching**: Coaches have limited visibility into user progress; insights depend on users self-reporting during live sessions
- **User experience**: Spreadsheets are clunky on mobile, easy to abandon, and don't provide any automated feedback

### 2.3 Impact Analysis

- **Tracking compliance**: Without a frictionless tracking experience, users fail to maintain the consistent data logging that the AIM process depends on
- **Mobile accessibility**: Spreadsheet trackers are effectively unusable on smartphones, where most users are likely to log meals and daily HEC
- **Coaching efficiency**: Coaches spend time gathering data manually instead of providing personalized guidance
- **Engagement**: Users lose motivation mid-program when they don't see clear trends or receive timely feedback on their progress

### 2.4 Business Value

- **Revenue enablement**: A digital platform supports premium pricing and higher enrollment capacity without proportionally increasing coaching overhead
- **Retention improvement**: Frictionless tracking and automated insights keep users engaged throughout the full program duration
- **Coaching leverage**: Automated scenario detection and dashboards let coaches serve more users effectively
- **Scalability**: Moves from a manual, one-cohort-at-a-time model to a platform that can run multiple concurrent cohorts

## 3. Goals & Success Metrics

### 3.1 Primary Goals

1. **Digitize all tracking workflows** — replace spreadsheet trackers with an intuitive web-based interface that works across devices
2. **Automate the AIM process** — detect user scenarios from tracking data and surface personalized modification guidance
3. **Give coaches real-time visibility** — dashboard with individual profiles, cohort metrics, and automated flags for at-risk users
4. **Deliver course content digitally** — time-gated modules with embedded video from membership.io and downloadable resources

### 3.2 Success Metrics

| Metric | Current Baseline | Target | Measurement Method | Timeline |
|--------|------------------|--------|-------------------|----------|
| Weekly tracking compliance | ~30% (estimated) | 70%+ | % of enrolled users who log all trackers weekly | 6 months post-launch |
| User retention (full program) | Unknown | 80%+ | % of users active through final week | 6 months post-launch |
| Coach time on admin tasks | ~50% of session prep | <20% | Coach self-report survey | 3 months post-launch |
| User HEC improvement | N/A (no historical data) | 60%+ show improvement | Average HEC score increase from week 1 to program end | 6 months post-launch |
| Active enrolled users | ~50 per cohort | 100-500 across cohorts | Platform analytics | 12 months post-launch |

### 3.3 Non-Goals

- Building a native mobile app (responsive web is sufficient for year 1)
- Replacing membership.io entirely (videos remain hosted there; the app embeds them)
- Building community features (forums, group chat, accountability groups)
- Integrating payment processing (enrollment is managed outside the app)
- Supporting offline usage

## 4. User Research

### 4.1 Target Users

#### Primary Persona: Sarah (Program Participant)
- **Role/Description**: A woman enrolled in the Metabolic Reboot group coaching program, typically 30-60 years old, seeking to heal her metabolism, balance hormones, and achieve sustainable weight management
- **Goals**: Track her HEC, measurements, and meals consistently; understand her metabolic patterns; follow the AIM process to modify her eating plan; access weekly course materials
- **Pain Points**: Spreadsheet trackers are hard to use on her phone; she forgets to log meals; she can't easily see her trends over time; she doesn't always know which AIM scenario she falls into
- **Context**: Logs meals during or after eating (phone), does weekly assessments on weekends (phone or tablet), reviews course content in the evening (tablet or desktop)
- **Technical Proficiency**: Moderate — comfortable with web apps and smartphones, not a power user

#### Secondary Persona: Coach/Admin
- **Role/Description**: A Healthy Free Life coach or administrator who manages the program, creates content, and guides users through their metabolic reboot journey
- **Goals**: See how each user is progressing at a glance; identify users who are struggling; manage course content and scheduling; send targeted encouragement or guidance
- **Pain Points**: Can't see user tracking data without asking during live sessions; manually tracks who is engaged and who is falling behind; content distribution is fragmented across email, membership.io, and live sessions

### 4.2 User Journey Map

```mermaid
flowchart TD
    A["Receives Invite"]:::primary --> B["Creates Account"]:::primary --> C["Set Baseline Measurements"]:::primary
    A -.- A1["Email from Coach"]:::neutral
    B -.- B1["Email/password, magic link, or Google"]:::neutral
    C -.- C1["Starting weight, measurements, first HEC & vitality"]:::neutral

    C --> D["Daily: Log Meals + HEC"]:::secondary
    C --> E["Weekly: Full Assessment"]:::secondary

    D -.- D1["Quick checkboxes for A/B/C/D + post-meal HEC"]:::neutral
    E -.- E1["HEC scores, vitality, body measurements"]:::neutral

    D --> F["View Insights"]:::success
    E --> F

    F -.- F1["AIM scenario detection, modification guidance, trend charts"]:::neutral
    F --> G["Weekly: Access New Module"]:::warning
    G -.- G1["Time-gated content unlocks on enrollment schedule"]:::neutral
    G --> H["Watch Video, Read Materials"]:::warning

    classDef primary fill:#dbeafe,stroke:#2563eb,color:#000
    classDef secondary fill:#f3e8ff,stroke:#7c3aed,color:#000
    classDef success fill:#dcfce7,stroke:#16a34a,color:#000
    classDef warning fill:#fef3c7,stroke:#d97706,color:#000
    classDef neutral fill:#f3f4f6,stroke:#6b7280,color:#000
```

### 4.3 User Workflows

#### Workflow 1: Daily Meal Tracking

```mermaid
graph TD
    A["User opens app"] --> B["Navigates to Meal Tracker"]
    B --> C["Selects current day"]
    C --> D{"Quick mode or Detailed?"}
    D -->|"Quick"| E["Checks boxes: A✓ B✓ C✓ D✓"]
    D -->|"Detailed"| F["Checks boxes + adds food notes"]
    E --> G["Rates post-meal HEC (1-10 each)"]
    F --> G
    G --> H{"More meals to log?"}
    H -->|"Yes"| C
    H -->|"No"| I["Views daily summary"]
    I --> J["Total HEC for day displayed"]

    style A fill:#f9f9f9,stroke:#8b4c5a,color:#000
    style J fill:#f0f7f0,stroke:#4a7c59,color:#000
```

#### Workflow 2: Weekly Assessment

```mermaid
graph TD
    A["Weekly reminder notification"] --> B["User opens Weekly Assessment"]
    B --> C["Enters HEC scores: Hunger, Energy, Cravings (1-10)"]
    C --> D["Enters Weight"]
    D --> E{"Measurement week?"}
    E -->|"Weekly: Bust, Waist, Hips"| F["Enters weekly measurements"]
    E -->|"Monthly: All measurements"| G["Enters all body measurements"]
    E -->|"Not this week"| H["Skips measurements"]
    F --> I["Enters Vitality scores (6 categories, 1-10)"]
    G --> I
    H --> I
    I --> J["Assessment saved"]
    J --> K["AIM Scenario detected"]
    K --> L["Modification guidance displayed"]

    style A fill:#f9f9f9,stroke:#8b4c5a,color:#000
    style L fill:#f0f7f0,stroke:#4a7c59,color:#000
```

#### Workflow 3: Admin Reviewing Users

```mermaid
graph TD
    A["Coach opens Admin Dashboard"] --> B["Views Cohort Overview"]
    B --> C{"Automated alerts?"}
    C -->|"Yes"| D["Reviews flagged users"]
    C -->|"No"| E["Browses user list"]
    D --> F["Opens individual user profile"]
    E --> F
    F --> G["Reviews HEC trends, measurements, compliance"]
    G --> H{"Action needed?"}
    H -->|"Yes"| I["Sends in-app notification or email to user"]
    H -->|"No"| J["Returns to cohort view"]

    style A fill:#f9f9f9,stroke:#8b4c5a,color:#000
    style I fill:#fff3e0,stroke:#e65100,color:#000
```

## 5. Functional Requirements

### 5.1 Feature: Invite-Only Authentication

**Priority**: P0 (Critical)
**Complexity**: Medium
**Phase**: 1

#### User Stories

**US-001**: As an admin, I want to invite users by email so that only enrolled coaching clients can access the platform.

**Acceptance Criteria**:
- [ ] Admin can enter an email address and send an invitation
- [ ] Invitation email contains a unique, time-limited registration link
- [ ] Invited user can create an account via email/password, magic link, or Google sign-in
- [ ] Users who are not invited cannot register
- [ ] Admin can view pending, accepted, and expired invitations
- [ ] Invitations expire after 7 days by default (configurable)

**US-002**: As a user, I want to sign in with my preferred method (email/password, magic link, or Google) so that I can access my account easily.

**Acceptance Criteria**:
- [ ] Sign-in page presents all three options
- [ ] Magic link sends a one-time login link to the user's registered email
- [ ] Google sign-in only works if the Google email matches an invited/registered account
- [ ] Session persists across browser tabs and survives page refresh
- [ ] Session expires after 30 days of inactivity

**Technical Notes**:
- Auth.js (NextAuth v5) with PostgreSQL adapter
- Custom `signIn` callback validates user exists in invitations/users table
- Google OAuth provider restricted to registered emails
- Email provider for magic links (requires email service — Resend or similar)

**Edge Cases**:
| Scenario | Input | Expected Behavior |
|----------|-------|-------------------|
| Invited user tries Google sign-in with different email | Google email doesn't match invitation | Error: "This email is not associated with an invitation" |
| Expired invitation link clicked | Registration link older than 7 days | Error: "This invitation has expired. Please contact your coach." |
| User tries to register without invitation | Direct navigation to registration | Registration form hidden; shows "This platform is invite-only" |
| Magic link used twice | Second click on same magic link | Error: "This link has already been used" |

**Error Handling**:
| Error Condition | User Message | System Action |
|-----------------|--------------|---------------|
| Invalid credentials | "Invalid email or password" | Log failed attempt, no lockout for first 5 attempts |
| Account locked (5+ failed attempts) | "Account temporarily locked. Try again in 15 minutes." | Lock account for 15 minutes |
| Email service failure (magic link) | "Unable to send login link. Please try password login." | Log error, retry once, fall back gracefully |

---

### 5.2 Feature: Weekly HEC Tracker

**Priority**: P0 (Critical)
**Complexity**: Medium
**Phase**: 1

#### User Stories

**US-003**: As a user, I want to log my weekly Hunger, Energy, and Cravings scores so that I can monitor my metabolic balance.

**Acceptance Criteria**:
- [ ] User can rate Hunger on a 1-10 scale (1 = starving all the time, 10 = slight hunger before meals)
- [ ] User can rate Energy on a 1-10 scale (1 = exhausted, 10 = energizer bunny)
- [ ] User can rate Cravings on a 1-10 scale (1 = intense cravings, 10 = rarely have cravings)
- [ ] Total HEC score is automatically calculated (sum of all three)
- [ ] Visual indicator shows status: below 15 = needs attention, 15-20 = good, 20+ = great, 30 = exceptional
- [ ] User can view HEC history for all past weeks
- [ ] User can edit/backfill HEC entries for any past week
- [ ] HEC trend line chart shows score progression over time

**Technical Notes**:
- Slider or number stepper input for 1-10 values
- HEC status thresholds: <15 = "Out of Check" (red), 15-20 = "Good" (yellow), 20+ = "Great" (green)
- These thresholds drive AIM scenario detection in Phase 2

**Edge Cases**:
| Scenario | Input | Expected Behavior |
|----------|-------|-------------------|
| User enters HEC for future week | Date beyond current week | Prevent entry; show "You can only log for current or past weeks" |
| User edits a past HEC entry | Changed score for week 3 | Save new value, recalculate totals, update trend chart, log edit timestamp |
| First week of program (no history) | No prior data | Show empty state with encouraging onboarding message |

---

### 5.3 Feature: Body Measurements Tracker

**Priority**: P0 (Critical)
**Complexity**: Medium
**Phase**: 1

#### User Stories

**US-004**: As a user, I want to record my body measurements weekly so that I can track physical changes beyond the scale.

**Acceptance Criteria**:
- [ ] User can enter Weight (weekly)
- [ ] User can enter Bust, Waist, and Hips measurements (weekly)
- [ ] User can enter Chest, Upper Arm (Left/Right), and Thigh (Left/Right) measurements (every 4 weeks, but editable anytime)
- [ ] Total Inches is automatically calculated from all measurements
- [ ] User can view measurement history for all past weeks
- [ ] User can edit/backfill measurements for any past week
- [ ] Progress chart shows measurement trends over time
- [ ] Week-over-week change is displayed (gained/lost per measurement area)

**Technical Notes**:
- Measurements stored in inches (with option to display in cm)
- "Every 4 weeks" is a UI hint, not a restriction — all fields always available
- Total inches = bust + waist + hips + chest + left arm + right arm + left thigh + right thigh
- Highlight measurement areas where change is occurring (positive reinforcement)

**Edge Cases**:
| Scenario | Input | Expected Behavior |
|----------|-------|-------------------|
| User skips optional measurements | Only enters weight + bust/waist/hips | Save partial entry; total inches calculated from available measurements |
| User enters measurement of 0 | 0 for waist | Validation error: "Please enter a valid measurement" |
| User enters unrealistic value | 500 inches for waist | Soft warning: "This seems unusually high. Please verify your entry." (allow save) |

---

### 5.4 Feature: Vitality Tracker

**Priority**: P0 (Critical)
**Complexity**: Low
**Phase**: 1

#### User Stories

**US-005**: As a user, I want to rate my vitality markers weekly so that I can track non-scale improvements to my health and life.

**Acceptance Criteria**:
- [ ] User can rate each of 6 vitality categories on a 1-10 scale: Sleep, Mood, Skin, Digestion, Pain, Stress Management
- [ ] Total Vitality score is automatically calculated (sum of all six)
- [ ] User can view vitality history for all past weeks
- [ ] User can edit/backfill vitality entries for any past week
- [ ] Vitality trend chart shows progression over time
- [ ] Individual category trends are visible (e.g., sleep improving while digestion stays flat)

**Technical Notes**:
- Consider a radar/spider chart for vitality visualization — shows balance across all 6 categories at a glance
- Pain scoring note: 1 = severe pain, 10 = pain-free (inverted interpretation from typical pain scales — match the PDF convention)

---

### 5.5 Feature: Meal Tracker (Hybrid)

**Priority**: P0 (Critical)
**Complexity**: High
**Phase**: 1

#### User Stories

**US-006**: As a user, I want to track my daily meals with quick checkboxes so that I can log compliance in seconds.

**Acceptance Criteria**:
- [ ] User sees a daily view with slots for Meal 1, Meal 2, Meal 3, Meal 4 (optional), and Snack (optional)
- [ ] Each meal has checkboxes for: A (Protein 30+g), B (Greens/fiber), C (Fats), D (Starch)
- [ ] Each meal has a post-meal HEC rating (1-10 for each: hunger, energy, cravings) — logged 2-3 hours after eating
- [ ] User can toggle between Quick mode (checkboxes only) and Detailed mode (checkboxes + text notes)
- [ ] User can select their eating plan variant: 3:2:1 (standard), 4:2:2 (exerciser), or 3:3 (weight maintenance)
- [ ] Meal structure adapts to the selected plan (e.g., 3:2:1 shows 3 meals with specific starch rules)
- [ ] Daily compliance summary shows how well the user followed their plan
- [ ] User can navigate to any past day and view/edit entries
- [ ] Monthly calendar view shows compliance at a glance (color-coded days)

**US-007**: As a user, I want to add detailed notes about what I ate so that I can identify trigger foods and patterns.

**Acceptance Criteria**:
- [ ] Each meal has an expandable text field for food notes
- [ ] Notes are optional and do not affect compliance tracking
- [ ] Notes are searchable (future enhancement consideration)

**Technical Notes**:
- Eating plan rules for compliance calculation:
  - **3:2:1**: 3 meals total. 2 meals must have A+B+C+D. 1 meal must have A+B only (no starch). Plus 1 protein-rich snack.
  - **4:2:2**: 4 meals total. 2 meals have A+B only. 2 meals have A+B+D (small starch). Plus optional snack.
  - **3:3**: 3 meals total. All 3 meals have A+B+C+D. Plus protein snack.
- Post-meal HEC is per-meal, separate from the weekly HEC assessment
- Calendar view: green = fully compliant, yellow = partial, red = not logged, gray = future

**Edge Cases**:
| Scenario | Input | Expected Behavior |
|----------|-------|-------------------|
| User changes eating plan mid-program | Switches from 3:2:1 to 4:2:2 | Plan change takes effect from today forward; historical data retains original plan context |
| User logs a meal but not the post-meal HEC | Checkboxes filled, HEC blank | Save meal data; show gentle reminder "Don't forget to rate your HEC 2-3 hours after eating" |
| User logs meals out of order | Logs dinner before lunch | Allow out-of-order entry; meals organized by slot (Meal 1, 2, 3), not by time |

---

### 5.6 Feature: Smart Insights — AIM Scenario Detection

**Priority**: P1 (High)
**Complexity**: High
**Phase**: 2

#### User Stories

**US-008**: As a user, I want the app to automatically detect my AIM scenario so that I know which modification steps to follow.

**Acceptance Criteria**:
- [ ] After a weekly assessment is submitted, the app classifies the user into one of 4 scenarios:
  - Scenario 1: HEC in check + losing inches/weight (ideal state)
  - Scenario 2: HEC in check + NOT losing inches/weight
  - Scenario 3: HEC NOT in check + losing inches/weight (dieter's trap)
  - Scenario 4: HEC NOT in check + NOT losing inches/weight (worst case)
- [ ] "HEC in check" is defined as total HEC score >= 15
- [ ] "Losing inches/weight" is determined by comparing current week to previous week (any reduction in total inches or weight)
- [ ] The detected scenario is displayed prominently on the user's dashboard
- [ ] Relevant "How to Modify" steps from the AIM process are shown automatically
- [ ] If the user has been in the same non-ideal scenario for 3+ consecutive weeks, a coach notification is triggered

**US-009**: As a user, I want an interactive decision tree to walk me through the AIM investigation process so that I can understand my metabolic patterns.

**Acceptance Criteria**:
- [ ] A guided flow asks the user step-by-step questions about their week
- [ ] The tree leads to the correct scenario with explanations
- [ ] Each scenario presents ordered modification steps (e.g., "Step 1: Cut starchy foods back")
- [ ] Users can mark which modification steps they've tried
- [ ] The decision tree can be accessed independently from the automated detection

**Technical Notes**:
- Scenario detection logic:
  ```
  hec_in_check = total_hec >= 15
  losing = (current_total_inches < previous_total_inches) OR (current_weight < previous_weight)

  if hec_in_check AND losing: scenario = 1
  if hec_in_check AND NOT losing: scenario = 2
  if NOT hec_in_check AND losing: scenario = 3
  if NOT hec_in_check AND NOT losing: scenario = 4
  ```
- Modification steps per scenario are defined content (from the course PDFs) — stored as structured data, not hardcoded
- First 4 weeks (Prepare phase): HEC/vitality only, no weight/inches expectations — scenario detection should note this

---

### 5.7 Feature: Dashboard Visualization

**Priority**: P1 (High)
**Complexity**: Medium
**Phase**: 2

#### User Stories

**US-010**: As a user, I want to see my health trends visualized in charts so that I can understand my progress at a glance.

**Acceptance Criteria**:
- [ ] HEC trend line chart (weekly totals over time, with threshold lines at 15 and 20)
- [ ] Body measurements chart (weight + total inches over time)
- [ ] Vitality radar chart (current week's 6 categories displayed as a spider chart)
- [ ] Vitality trend line (total vitality score over time)
- [ ] Meal compliance calendar (monthly view with color-coded days)
- [ ] Current AIM scenario badge (Scenario 1/2/3/4 with color coding)
- [ ] Week-over-week summary card (key changes from last week)
- [ ] All charts support date range filtering

**Technical Notes**:
- Built with Recharts (React charting library)
- Responsive design — charts resize for mobile without losing readability
- Charts should use accessible color palettes (distinguishable by colorblind users)

---

### 5.8 Feature: Time-Gated Course Content

**Priority**: P1 (High)
**Complexity**: Medium
**Phase**: 3

#### User Stories

**US-011**: As a user, I want to access my weekly course modules so that I can learn the Metabolic Reboot methodology at the right pace.

**Acceptance Criteria**:
- [ ] Modules are organized into Prepare phase and Reboot phase
- [ ] Each module unlocks on a schedule based on the user's enrollment date (e.g., Module 1 = day 0, Module 2 = day 7)
- [ ] Locked modules show title and unlock date but content is inaccessible
- [ ] Unlocked modules display: title, description, video embed(s), PDF attachments, and text content
- [ ] User's progress through each module is tracked (viewed/not viewed)
- [ ] A course progress indicator shows overall completion percentage

**US-012**: As a user, I want to watch course videos within the app so that I don't need to navigate to a separate platform.

**Acceptance Criteria**:
- [ ] Videos from membership.io are embedded via domain-restricted iframes
- [ ] Videos play inline without leaving the app
- [ ] Video embed sizing is responsive across devices
- [ ] If a video fails to load, a fallback message with a direct link is shown

**Technical Notes**:
- Membership.io embeds: set Privacy to "Domain Embed" and configure approved domain
- Embed codes are stored in the database per module (admin manages via CMS)
- Course structure and unlock schedule are configurable by admin
- No reliance on membership.io's progress API — progress is tracked in the app's database

---

### 5.9 Feature: Notification System

**Priority**: P1 (High)
**Complexity**: Medium
**Phase**: 2

#### User Stories

**US-013**: As a user, I want to receive reminders to track my metrics so that I don't forget and break my tracking habit.

**Acceptance Criteria**:
- [ ] Weekly email reminder to complete the weekly assessment (configurable day/time)
- [ ] Email notification when a new course module unlocks
- [ ] In-app notification bell with unread count badge
- [ ] Notification center listing all recent notifications (read/unread states)
- [ ] User can configure notification preferences (enable/disable email reminders)

**US-014**: As a coach, I want to be notified when users need attention so that I can intervene before they drop off.

**Acceptance Criteria**:
- [ ] Coach receives alerts when a user hasn't logged tracking data for 7+ days
- [ ] Coach receives alerts when a user's HEC trend is declining for 3+ consecutive weeks
- [ ] Alerts appear in the admin dashboard and optionally via email
- [ ] Coach can dismiss alerts after reviewing

**Technical Notes**:
- Email delivery via a transactional email service (Resend recommended for Next.js ecosystem)
- In-app notifications stored in database, queried on page load and via polling (no WebSocket needed at this scale)
- Notification generation runs as a scheduled background job (Vercel Cron Jobs)

---

### 5.10 Feature: Admin Dashboard

**Priority**: P1 (High)
**Complexity**: High
**Phase**: 4

#### User Stories

**US-015**: As a coach, I want to view individual user profiles with their complete tracking history so that I can provide personalized guidance.

**Acceptance Criteria**:
- [ ] Admin can search and browse all enrolled users
- [ ] Individual profile shows: current AIM scenario, HEC trends, measurement history, vitality trends, meal compliance rate
- [ ] Admin can view a user's complete tracking timeline
- [ ] Admin can send a direct notification (in-app or email) to a specific user

**US-016**: As a coach, I want a cohort overview so that I can see how the group is performing as a whole.

**Acceptance Criteria**:
- [ ] Aggregate metrics: average HEC score, average compliance rate, active user count
- [ ] Distribution charts: how many users are in each AIM scenario
- [ ] Engagement metrics: % of users who tracked this week, streak counts
- [ ] Sortable/filterable user list within cohort view

**US-017**: As an admin, I want to manage course content so that I can update modules without developer intervention.

**Acceptance Criteria**:
- [ ] Admin can create, edit, and delete course modules
- [ ] Admin can set module unlock timing (day offset from enrollment)
- [ ] Admin can add/remove video embed codes per module
- [ ] Admin can upload and attach PDF resources to modules
- [ ] Admin can reorder modules within phases
- [ ] Changes are previewed before publishing

**US-018**: As an admin, I want to manage users so that I can control who has access to the platform.

**Acceptance Criteria**:
- [ ] Admin can invite new users by email (single or batch)
- [ ] Admin can view user status: invited, active, inactive
- [ ] Admin can deactivate a user account (revokes access, preserves data)
- [ ] Admin can reactivate a deactivated account
- [ ] Admin can assign users to cohorts for grouping

**Error Handling**:
| Error Condition | User Message | System Action |
|-----------------|--------------|---------------|
| Invite email already registered | "This email is already registered" | Highlight existing user in list |
| Batch invite with invalid emails | "X of Y emails are invalid" | Skip invalid, process valid, report results |

---

## 6. Non-Functional Requirements

### 6.1 Performance Requirements

| Metric | Requirement | Measurement Method |
|--------|-------------|-------------------|
| Page Load (P50) | < 1.5s | Vercel Analytics / Lighthouse |
| Page Load (P99) | < 3s | Vercel Analytics |
| API Response (P50) | < 200ms | Server-side logging |
| API Response (P99) | < 500ms | Server-side logging |
| Concurrent Users | 100 users | Load testing |
| Largest Contentful Paint | < 2.5s | Core Web Vitals |

### 6.2 Security Requirements

#### Authentication
- Auth.js (NextAuth v5) with PostgreSQL adapter
- Multi-method: email/password (bcrypt hashing), magic links (signed tokens), Google OAuth
- Invite-only registration enforced via server-side middleware
- Session-based auth with 30-day inactivity timeout
- Account lockout after 5 consecutive failed login attempts (15-minute lockout)

#### Authorization
| Role | Permissions |
|------|------------|
| User | View/edit own tracking data, view unlocked course content, manage own profile and notification preferences |
| Admin | All User permissions + manage users (invite/deactivate), manage course content, view all user data, view cohort analytics, manage notifications |

#### Data Protection
- Encryption in transit: HTTPS enforced (Vercel default)
- Encryption at rest: Database-level encryption (provider default)
- PII handling: Names and email addresses stored; health data associated with user IDs
- No credit card or payment data stored in the application
- Data export: Users can request export of their tracking data (future consideration)

### 6.3 Scalability Requirements
- Designed for 100-500 concurrent users in year 1
- PostgreSQL can handle this scale without sharding or read replicas
- Vercel serverless functions auto-scale within this range
- No dedicated caching layer needed at this scale; consider if growth exceeds 2,000 users

### 6.4 Reliability Requirements
- Uptime SLA: 99.5% (Vercel's platform SLA)
- Recovery Time Objective (RTO): < 1 hour
- Recovery Point Objective (RPO): < 1 hour (continuous database backups)
- Data durability: Database provider's built-in backup and replication

### 6.5 Accessibility Requirements
- WCAG 2.1 AA compliance
- All form inputs have proper labels and ARIA attributes
- Color is never the sole indicator of status (always paired with text/icons)
- Charts include text-based summaries for screen readers
- Keyboard navigation for all interactive elements
- Minimum contrast ratio of 4.5:1 for text
- Focus indicators visible on all interactive elements
- Touch targets minimum 44x44px on mobile

## 7. Technical Architecture

### 7.1 System Overview

```mermaid
C4Container
    title Container Diagram — Metabolic Reboot Platform

    Person(user, "Program Participant", "Enrolled user tracking health metrics and viewing course content")
    Person(coach, "Coach/Admin", "Manages users, content, and views cohort analytics")

    System_Boundary(platform, "Metabolic Reboot Platform") {
        Container(nextjs, "Next.js App", "React, TypeScript, Tailwind, shadcn/ui", "Server-rendered UI with App Router, deployed on Vercel Edge Network")
        Container(api, "API Routes", "Next.js API Routes", "REST API for tracking, auth, admin, and content operations")
        Container(auth, "Auth.js", "NextAuth v5", "Multi-method authentication with PostgreSQL adapter")
        Container(cron, "Cron Jobs", "Vercel Cron", "Scheduled reminders, alerts, module unlocks, invitation expiry")
        Container(email, "Email Service", "Resend", "Transactional emails for invites, magic links, reminders")
        ContainerDb(db, "PostgreSQL", "Primary Database", "Users, tracking data, assessments, course content, notifications")
        Container(storage, "File Storage", "Vercel Blob / S3", "PDF resources for course materials")
    }

    System_Ext(membershipio, "membership.io", "Video hosting platform with iframe embeds and REST API v2")
    System_Ext(google, "Google OAuth", "Social sign-in provider")

    Rel(user, nextjs, "Uses", "HTTPS")
    Rel(coach, nextjs, "Manages", "HTTPS")
    Rel(nextjs, api, "Calls", "Internal")
    Rel(api, auth, "Authenticates via", "Session")
    Rel(api, db, "Reads/writes", "SQL")
    Rel(api, storage, "Uploads/downloads", "HTTPS")
    Rel(cron, db, "Queries", "SQL")
    Rel(cron, email, "Triggers", "API")
    Rel(api, email, "Sends", "API")
    Rel(nextjs, membershipio, "Embeds video", "iframe/HTTPS")
    Rel(api, membershipio, "Syncs users", "REST API")
    Rel(auth, google, "OAuth flow", "HTTPS")

    UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="1")
```

### 7.2 Tech Stack

| Layer | Technology | Justification |
|-------|------------|---------------|
| Framework | Next.js (App Router) | Full-stack React with SSR, API routes, excellent Vercel integration |
| Language | TypeScript | Type safety for health data models, better DX, catch errors at compile time |
| Styling | Tailwind CSS + shadcn/ui | Utility-first CSS with accessible, customizable component library |
| Charts | Recharts | React-native SVG charting, responsive, composable API |
| Auth | Auth.js (NextAuth v5) | Multi-provider auth with PostgreSQL adapter, Next.js first-class support |
| Database | PostgreSQL | Relational model ideal for structured tracking data, strong typing, JSON support |
| ORM | Prisma or Drizzle | Type-safe database queries, migrations, schema management |
| Email | Resend | Modern transactional email API, great Next.js/React integration |
| Hosting | Vercel | Zero-config deployment, edge network, serverless functions, cron jobs |
| File Storage | Vercel Blob or S3 | PDF resource storage for course materials |
| Testing | Playwright | E2E browser testing, cross-browser support |
| Video Host | membership.io | Existing video content platform, iframe embedding |

### 7.3 Data Models

#### Entity: User

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, NOT NULL | Unique identifier |
| email | VARCHAR(255) | UNIQUE, NOT NULL | Login email |
| name | VARCHAR(255) | NOT NULL | Display name |
| role | ENUM('user', 'admin') | NOT NULL, DEFAULT 'user' | Authorization role |
| eating_plan | ENUM('3_2_1', '4_2_2', '3_3') | DEFAULT '3_2_1' | Active eating plan variant |
| enrolled_at | TIMESTAMP | NOT NULL | Enrollment date (drives content unlock schedule) |
| status | ENUM('invited', 'active', 'inactive') | NOT NULL, DEFAULT 'invited' | Account status |
| cohort_id | UUID | FK → Cohort, NULLABLE | Assigned cohort for grouping |
| created_at | TIMESTAMP | NOT NULL | Record creation |
| updated_at | TIMESTAMP | NOT NULL | Last update |

**Indexes**: `idx_user_email` (email), `idx_user_status` (status), `idx_user_cohort` (cohort_id)

#### Entity: Invitation

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, NOT NULL | Unique identifier |
| email | VARCHAR(255) | NOT NULL | Invited email |
| token | VARCHAR(255) | UNIQUE, NOT NULL | Registration token |
| invited_by | UUID | FK → User, NOT NULL | Admin who sent invitation |
| status | ENUM('pending', 'accepted', 'expired') | NOT NULL, DEFAULT 'pending' | Invitation status |
| expires_at | TIMESTAMP | NOT NULL | Expiration date (default: 7 days) |
| created_at | TIMESTAMP | NOT NULL | Record creation |

#### Entity: WeeklyAssessment

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, NOT NULL | Unique identifier |
| user_id | UUID | FK → User, NOT NULL | Owner |
| week_of | DATE | NOT NULL | Monday of the assessment week |
| hunger | INTEGER | CHECK(1-10) | Hunger score |
| energy | INTEGER | CHECK(1-10) | Energy score |
| cravings | INTEGER | CHECK(1-10) | Cravings score |
| total_hec | INTEGER | GENERATED (hunger + energy + cravings) | Computed HEC total |
| sleep | INTEGER | CHECK(1-10), NULLABLE | Vitality: sleep |
| mood | INTEGER | CHECK(1-10), NULLABLE | Vitality: mood |
| skin | INTEGER | CHECK(1-10), NULLABLE | Vitality: skin |
| digestion | INTEGER | CHECK(1-10), NULLABLE | Vitality: digestion |
| pain | INTEGER | CHECK(1-10), NULLABLE | Vitality: pain |
| stress_management | INTEGER | CHECK(1-10), NULLABLE | Vitality: stress |
| total_vitality | INTEGER | GENERATED | Computed vitality total |
| scenario | INTEGER | CHECK(1-4), NULLABLE | Detected AIM scenario |
| created_at | TIMESTAMP | NOT NULL | Record creation |
| updated_at | TIMESTAMP | NOT NULL | Last update |

**Indexes**: `idx_assessment_user_week` (user_id, week_of) UNIQUE, `idx_assessment_user` (user_id)

#### Entity: BodyMeasurement

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, NOT NULL | Unique identifier |
| user_id | UUID | FK → User, NOT NULL | Owner |
| week_of | DATE | NOT NULL | Monday of the measurement week |
| weight | DECIMAL(5,1) | NULLABLE | Body weight (lbs) |
| bust | DECIMAL(5,1) | NULLABLE | Bust measurement (inches) |
| waist | DECIMAL(5,1) | NULLABLE | Waist measurement (inches) |
| hips | DECIMAL(5,1) | NULLABLE | Hips measurement (inches) |
| chest | DECIMAL(5,1) | NULLABLE | Chest measurement (inches) |
| upper_arm_left | DECIMAL(5,1) | NULLABLE | Left upper arm (inches) |
| upper_arm_right | DECIMAL(5,1) | NULLABLE | Right upper arm (inches) |
| thigh_left | DECIMAL(5,1) | NULLABLE | Left thigh (inches) |
| thigh_right | DECIMAL(5,1) | NULLABLE | Right thigh (inches) |
| total_inches | DECIMAL(6,1) | GENERATED | Sum of all measurements |
| created_at | TIMESTAMP | NOT NULL | Record creation |
| updated_at | TIMESTAMP | NOT NULL | Last update |

**Indexes**: `idx_measurement_user_week` (user_id, week_of) UNIQUE, `idx_measurement_user` (user_id)

#### Entity: MealEntry

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, NOT NULL | Unique identifier |
| user_id | UUID | FK → User, NOT NULL | Owner |
| date | DATE | NOT NULL | Day of entry |
| meal_slot | INTEGER | CHECK(1-5), NOT NULL | 1-4 = meals, 5 = snack |
| protein | BOOLEAN | DEFAULT false | Column A: Protein 30+g |
| greens | BOOLEAN | DEFAULT false | Column B: Greens/fiber |
| fats | BOOLEAN | DEFAULT false | Column C: Fats |
| starch | BOOLEAN | DEFAULT false | Column D: Starch |
| hec_hunger | INTEGER | CHECK(1-10), NULLABLE | Post-meal hunger |
| hec_energy | INTEGER | CHECK(1-10), NULLABLE | Post-meal energy |
| hec_cravings | INTEGER | CHECK(1-10), NULLABLE | Post-meal cravings |
| notes | TEXT | NULLABLE | Optional food notes |
| created_at | TIMESTAMP | NOT NULL | Record creation |
| updated_at | TIMESTAMP | NOT NULL | Last update |

**Indexes**: `idx_meal_user_date_slot` (user_id, date, meal_slot) UNIQUE, `idx_meal_user_date` (user_id, date)

#### Entity: CourseModule

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, NOT NULL | Unique identifier |
| title | VARCHAR(255) | NOT NULL | Module title |
| description | TEXT | NULLABLE | Module description |
| phase | ENUM('prepare', 'reboot') | NOT NULL | Course phase |
| unlock_day_offset | INTEGER | NOT NULL, DEFAULT 0 | Days after enrollment to unlock |
| sort_order | INTEGER | NOT NULL | Display order within phase |
| content_body | TEXT | NULLABLE | Rich text content |
| video_embed_code | TEXT | NULLABLE | membership.io iframe embed code |
| is_published | BOOLEAN | DEFAULT false | Whether module is visible |
| created_at | TIMESTAMP | NOT NULL | Record creation |
| updated_at | TIMESTAMP | NOT NULL | Last update |

**Indexes**: `idx_module_phase_order` (phase, sort_order)

#### Entity: ModuleResource

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, NOT NULL | Unique identifier |
| module_id | UUID | FK → CourseModule, NOT NULL | Parent module |
| title | VARCHAR(255) | NOT NULL | Resource name |
| file_url | VARCHAR(500) | NOT NULL | Storage URL (Vercel Blob/S3) |
| file_type | VARCHAR(50) | NOT NULL | MIME type |
| sort_order | INTEGER | NOT NULL | Display order |
| created_at | TIMESTAMP | NOT NULL | Record creation |

#### Entity: UserModuleProgress

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, NOT NULL | Unique identifier |
| user_id | UUID | FK → User, NOT NULL | Owner |
| module_id | UUID | FK → CourseModule, NOT NULL | Module |
| viewed_at | TIMESTAMP | NULLABLE | When user first viewed module |
| completed_at | TIMESTAMP | NULLABLE | When user marked complete |

**Indexes**: `idx_progress_user_module` (user_id, module_id) UNIQUE

#### Entity: Notification

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, NOT NULL | Unique identifier |
| user_id | UUID | FK → User, NOT NULL | Recipient |
| type | ENUM('reminder', 'module_unlock', 'coach_message', 'alert') | NOT NULL | Notification category |
| title | VARCHAR(255) | NOT NULL | Notification title |
| body | TEXT | NOT NULL | Notification content |
| is_read | BOOLEAN | DEFAULT false | Read status |
| email_sent | BOOLEAN | DEFAULT false | Whether email was also sent |
| created_at | TIMESTAMP | NOT NULL | Record creation |

**Indexes**: `idx_notification_user_unread` (user_id, is_read), `idx_notification_user` (user_id)

#### Entity: Cohort

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, NOT NULL | Unique identifier |
| name | VARCHAR(255) | NOT NULL | Cohort name (e.g., "Spring 2026") |
| start_date | DATE | NOT NULL | Cohort start date |
| is_active | BOOLEAN | DEFAULT true | Whether cohort is currently running |
| created_at | TIMESTAMP | NOT NULL | Record creation |

#### Entity Relationships

```mermaid
erDiagram
    COHORT ||--o{ USER : "groups"
    USER ||--o{ INVITATION : "invites"
    USER ||--o{ WEEKLY_ASSESSMENT : "logs"
    USER ||--o{ BODY_MEASUREMENT : "records"
    USER ||--o{ MEAL_ENTRY : "tracks"
    USER ||--o{ USER_MODULE_PROGRESS : "completes"
    USER ||--o{ NOTIFICATION : "receives"
    COURSE_MODULE ||--o{ MODULE_RESOURCE : "contains"
    COURSE_MODULE ||--o{ USER_MODULE_PROGRESS : "tracked by"

    COHORT {
        uuid id PK
        string name
        date start_date
        boolean is_active
    }
    USER {
        uuid id PK
        string email UK
        string name
        string role
        string eating_plan
        uuid cohort_id FK
        timestamp enrolled_at
    }
    INVITATION {
        uuid id PK
        string email
        string token UK
        uuid invited_by FK
        string status
        timestamp expires_at
    }
    WEEKLY_ASSESSMENT {
        uuid id PK
        uuid user_id FK
        date week_of
        int hunger
        int energy
        int cravings
        int total_hec
        int scenario
    }
    BODY_MEASUREMENT {
        uuid id PK
        uuid user_id FK
        date week_of
        float weight
        float bust
        float waist
        float hips
        float total_inches
    }
    MEAL_ENTRY {
        uuid id PK
        uuid user_id FK
        date date
        int meal_slot
        boolean protein
        boolean greens
        boolean fats
        boolean starch
        text notes
    }
    COURSE_MODULE {
        uuid id PK
        string title
        string phase
        int unlock_day_offset
        int sort_order
        boolean is_published
    }
    MODULE_RESOURCE {
        uuid id PK
        uuid module_id FK
        string title
        string file_url
        string file_type
    }
    USER_MODULE_PROGRESS {
        uuid id PK
        uuid user_id FK
        uuid module_id FK
        timestamp viewed_at
        timestamp completed_at
    }
    NOTIFICATION {
        uuid id PK
        uuid user_id FK
        string type
        string title
        text body
        boolean is_read
    }
```

### 7.4 API Specifications

#### Endpoint: `POST /api/tracking/weekly-assessment`

**Purpose**: Create or update a weekly assessment (HEC + vitality scores)

**Authentication**: Required (session cookie via Auth.js)

**Request**:
```http
POST /api/tracking/weekly-assessment
Content-Type: application/json

{
  "week_of": "2026-02-17",
  "hunger": 7,
  "energy": 6,
  "cravings": 8,
  "sleep": 7,
  "mood": 6,
  "skin": 5,
  "digestion": 7,
  "pain": 8,
  "stress_management": 6
}
```

**Response**:

`200 OK`
```json
{
  "id": "uuid",
  "week_of": "2026-02-17",
  "hunger": 7,
  "energy": 6,
  "cravings": 8,
  "total_hec": 21,
  "hec_status": "great",
  "sleep": 7,
  "mood": 6,
  "skin": 5,
  "digestion": 7,
  "pain": 8,
  "stress_management": 6,
  "total_vitality": 39,
  "scenario": 1,
  "scenario_label": "HEC in check. Losing inches/weight.",
  "created_at": "2026-02-22T10:00:00Z"
}
```

`400 Bad Request`
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid score values",
    "details": [
      { "field": "hunger", "message": "Must be between 1 and 10" }
    ]
  }
}
```

---

#### Endpoint: `POST /api/tracking/body-measurement`

**Purpose**: Create or update body measurements for a given week

**Authentication**: Required

**Request**:
```http
POST /api/tracking/body-measurement
Content-Type: application/json

{
  "week_of": "2026-02-17",
  "weight": 165.5,
  "bust": 38.0,
  "waist": 32.5,
  "hips": 40.0,
  "chest": null,
  "upper_arm_left": null,
  "upper_arm_right": null,
  "thigh_left": null,
  "thigh_right": null
}
```

**Response**:

`200 OK`
```json
{
  "id": "uuid",
  "week_of": "2026-02-17",
  "weight": 165.5,
  "bust": 38.0,
  "waist": 32.5,
  "hips": 40.0,
  "total_inches": 110.5,
  "change_from_previous": {
    "weight": -1.5,
    "total_inches": -0.5,
    "direction": "losing"
  },
  "created_at": "2026-02-22T10:00:00Z"
}
```

---

#### Endpoint: `POST /api/tracking/meal`

**Purpose**: Log a meal entry for a specific day and meal slot

**Authentication**: Required

**Request**:
```http
POST /api/tracking/meal
Content-Type: application/json

{
  "date": "2026-02-22",
  "meal_slot": 1,
  "protein": true,
  "greens": true,
  "fats": true,
  "starch": false,
  "hec_hunger": 8,
  "hec_energy": 7,
  "hec_cravings": 9,
  "notes": "Chicken breast with large salad and olive oil dressing"
}
```

**Response**:

`200 OK`
```json
{
  "id": "uuid",
  "date": "2026-02-22",
  "meal_slot": 1,
  "protein": true,
  "greens": true,
  "fats": true,
  "starch": false,
  "hec_hunger": 8,
  "hec_energy": 7,
  "hec_cravings": 9,
  "hec_total": 24,
  "notes": "Chicken breast with large salad and olive oil dressing",
  "created_at": "2026-02-22T12:30:00Z"
}
```

---

#### Endpoint: `GET /api/tracking/dashboard`

**Purpose**: Retrieve user's dashboard data (latest assessment, trends, current scenario)

**Authentication**: Required

**Request**:
```http
GET /api/tracking/dashboard?weeks=12
```

**Response**:

`200 OK`
```json
{
  "current_scenario": {
    "number": 1,
    "label": "HEC in check. Losing inches/weight.",
    "weeks_in_scenario": 3
  },
  "latest_assessment": { ... },
  "hec_trend": [
    { "week_of": "2026-01-06", "total_hec": 18 },
    { "week_of": "2026-01-13", "total_hec": 20 }
  ],
  "measurement_trend": [
    { "week_of": "2026-01-06", "weight": 170.0, "total_inches": 115.0 },
    { "week_of": "2026-01-13", "weight": 168.5, "total_inches": 113.5 }
  ],
  "vitality_latest": {
    "sleep": 7, "mood": 6, "skin": 5,
    "digestion": 7, "pain": 8, "stress_management": 6
  },
  "meal_compliance": {
    "this_week": 0.85,
    "last_week": 0.78
  }
}
```

---

#### Endpoint: `GET /api/admin/cohort/:cohortId/overview`

**Purpose**: Retrieve cohort-level analytics for the admin dashboard

**Authentication**: Required (Admin role)

**Request**:
```http
GET /api/admin/cohort/uuid/overview
```

**Response**:

`200 OK`
```json
{
  "cohort": { "id": "uuid", "name": "Spring 2026", "start_date": "2026-03-01" },
  "total_users": 45,
  "active_this_week": 38,
  "average_hec": 18.5,
  "average_compliance": 0.72,
  "scenario_distribution": {
    "scenario_1": 15,
    "scenario_2": 12,
    "scenario_3": 8,
    "scenario_4": 10
  },
  "alerts": [
    {
      "user_id": "uuid",
      "user_name": "Jane Doe",
      "type": "inactive",
      "message": "No tracking data for 10 days",
      "created_at": "2026-02-22T08:00:00Z"
    }
  ]
}
```

---

#### Endpoint: `POST /api/admin/invitations`

**Purpose**: Invite one or more users to the platform

**Authentication**: Required (Admin role)

**Request**:
```http
POST /api/admin/invitations
Content-Type: application/json

{
  "emails": ["user1@example.com", "user2@example.com"],
  "cohort_id": "uuid"
}
```

**Response**:

`201 Created`
```json
{
  "sent": 2,
  "failed": 0,
  "invitations": [
    { "email": "user1@example.com", "status": "pending", "expires_at": "2026-03-01T00:00:00Z" },
    { "email": "user2@example.com", "status": "pending", "expires_at": "2026-03-01T00:00:00Z" }
  ]
}
```

---

### 7.5 Integration Points

| System | Type | Protocol | Purpose | Authentication |
|--------|------|----------|---------|----------------|
| membership.io | External API | REST/HTTPS | User sync, content metadata | Bearer token (API key) |
| membership.io | Embed | iframe/HTTPS | Video playback within app | Domain restriction |
| Google OAuth | External | OAuth 2.0 | Social sign-in | Client ID/Secret |
| Resend | External API | REST/HTTPS | Transactional email delivery | API key |

#### Integration: membership.io

**Overview**: Video content is hosted on membership.io and embedded in the app via domain-restricted iframes. The membership.io API (v2, Scale plan required) is used server-side to synchronize user access when users are invited or deactivated.

**Data Flow**:
```mermaid
sequenceDiagram
    participant Admin as Coach/Admin
    participant App as Metabolic Reboot App
    participant API as membership.io API
    participant Player as membership.io Player

    rect rgb(219, 234, 254)
        Note over Admin,API: Flow 1: User Sync (on invitation)
        Admin->>App: Invites user
        App->>API: POST /audience (create member)
        API-->>App: Member created
        App->>API: POST /audience/{id}/hubs/attach
        API-->>App: Hub access granted
    end

    rect rgb(220, 252, 231)
        Note over App,Player: Flow 2: Video Playback (on module view)
        App->>App: Check user auth + module unlocked
        App->>Player: Serve page with domain-restricted iframe
        Player-->>App: Video plays on approved domain
    end
```

**API Usage**:
- `POST /audience` — Create member when user accepts invitation
- `POST /audience/{id}/hubs/attach` — Grant hub access
- `DELETE /audience/{id}/hubs/detach` — Revoke access on deactivation
- `GET /files` — Retrieve content metadata for admin CMS

**Error Handling**:
- Retry policy: 3 attempts with exponential backoff for API calls
- Fallback: If membership.io API is down during invitation, queue the sync and retry via cron job
- Video embed failure: Show fallback message "Video unavailable. Please try refreshing the page."

**Constraints**:
- Requires membership.io Scale plan ($219/month)
- API base URL is `app.searchie.io/api/v2/` (legacy domain — verify during implementation)
- No SSO — app handles all authentication independently
- No granular progress API — all progress tracking is in the app's database

### 7.7 Technical Constraints

| Constraint | Impact | Mitigation |
|------------|--------|------------|
| membership.io has no SSO | Cannot share auth sessions between app and membership.io | Use domain-restricted embeds; gate content entirely on app side |
| membership.io API on legacy domain | Potential URL instability during platform transition | Centralize base URL in config; monitor for 405 errors; have fallback URL |
| membership.io requires Scale plan | $219/month ongoing cost for API access | Evaluate migration to Mux/Cloudflare Stream if cost becomes prohibitive |
| Vercel serverless function limits | 10-second default timeout, 50MB function size | Keep API routes lean; offload heavy computation to background jobs |
| No direct video URL from membership.io | Cannot build custom video player | Accept iframe embedding; style surrounding UI to integrate seamlessly |

## 8. Scope Definition

### 8.1 In Scope

- User authentication (invite-only, multi-method)
- All four digital trackers (HEC, measurements, vitality, meals)
- Smart insights with AIM scenario detection and modification guidance
- Interactive decision tree for AIM process
- Dashboard visualization (HEC trends, measurement charts, vitality radar, compliance calendar)
- Time-gated course content delivery with video embedding
- Email and in-app notification system
- Admin dashboard (user management, cohort analytics, content management, alerts)
- Responsive design for smartphones, tablets, and desktops
- WCAG 2.1 AA accessibility

### 8.2 Out of Scope

- **Native mobile apps**: Responsive web covers mobile use cases for year 1
- **Offline support**: Users will always have connectivity when using the app
- **Payment processing**: Enrollment and billing handled outside the app
- **Community features**: No forums, group chat, or social features
- **SMS notifications**: Email and in-app only
- **Third-party integrations**: No integrations beyond membership.io for now
- **AI-powered meal suggestions**: Not generating personalized meal plans
- **Calorie/macro counting**: The program philosophy avoids calorie counting; tracking is checklist-based

### 8.3 Future Considerations

- Native mobile app or PWA conversion if mobile usage dominates
- Migration from membership.io to self-hosted video (Mux, Cloudflare Stream) for full control
- Community features (group discussions, accountability partners)
- Payment integration (Stripe) for direct enrollment
- AI-powered insights (pattern recognition across users, personalized recommendations)
- Data export and portability (PDF reports, CSV exports)
- Multi-language support

## 9. Implementation Plan

### 9.1 Phase 1: Foundation & Trackers (MVP)

**Completion Criteria**: Users can sign up via invitation, log in, and track all four metrics (HEC, measurements, vitality, meals). Basic user profile and settings functional.

| Deliverable | Description | Technical Tasks | Dependencies |
|-------------|-------------|-----------------|--------------|
| Project setup | Next.js + TypeScript + Tailwind + shadcn/ui + Prisma/Drizzle | Initialize repo, configure linting, set up CI | None |
| Database schema | PostgreSQL with all core entities | Design schema, write migrations, seed data | Project setup |
| Authentication | Invite-only auth with email/pw, magic link, Google | Configure Auth.js, implement invite flow, sign-in pages | Database schema |
| HEC Tracker | Weekly HEC entry form with history and trend chart | Build form, API routes, history view, Recharts integration | Auth |
| Body Measurements Tracker | Weekly measurement form with history and charts | Build form, API routes, progress charts | Auth |
| Vitality Tracker | Weekly vitality entry with radar chart | Build form, API routes, radar chart | Auth |
| Meal Tracker | Daily meal logging with hybrid mode | Build daily view, calendar view, eating plan selector | Auth |
| User Profile | Basic profile page with settings | Profile view, notification preferences, eating plan selection | Auth |
| Responsive layout | Mobile-first responsive design | Layout components, navigation, mobile testing | All UI |

**Checkpoint Gate**:
- [ ] Schema review completed
- [ ] Auth flow tested end-to-end (all three methods)
- [ ] All trackers functional with data persistence
- [ ] Mobile responsiveness verified on 3+ device sizes
- [ ] Accessibility audit (WCAG 2.1 AA) on all forms

---

### 9.2 Phase 2: Smart Insights & Notifications

**Completion Criteria**: AIM scenario detection works automatically, users see personalized guidance, coaches receive alerts, notification system delivers emails and in-app messages.

| Deliverable | Description | Technical Tasks | Dependencies |
|-------------|-------------|-----------------|--------------|
| AIM Scenario Detection | Automatic scenario classification after weekly assessment | Implement detection logic, store scenario per assessment | Phase 1 trackers |
| Modification Guidance | Display scenario-specific steps from AIM process | Build guidance content system, conditional display | Scenario detection |
| Interactive Decision Tree | Guided AIM investigation walkthrough | Build step-by-step UI flow, branching logic | Content system |
| Dashboard | User dashboard with all visualizations | Aggregate queries, Recharts dashboard, responsive layout | Phase 1 trackers |
| Notification System | Email + in-app notifications | Notification model, Resend integration, in-app bell UI | Auth, database |
| Coach Alerts | Automated alerts for inactive users and declining HEC | Cron job for detection, alert generation logic | Notification system |

**Checkpoint Gate**:
- [ ] Scenario detection accuracy verified against manual test cases
- [ ] All 4 scenarios display correct modification guidance
- [ ] Email delivery tested and confirmed
- [ ] Coach alert triggers validated
- [ ] Dashboard performance acceptable (<3s load with 12 weeks of data)

---

### 9.3 Phase 3: Content Delivery

**Completion Criteria**: Course modules are viewable with time-gating, videos embed from membership.io, resources are downloadable, progress is tracked.

| Deliverable | Description | Technical Tasks | Dependencies |
|-------------|-------------|-----------------|--------------|
| Course Module System | Time-gated modules with content rendering | Module model, unlock logic based on enrollment date, content renderer | Phase 1 auth |
| Video Embedding | membership.io iframe embeds with domain restriction | Embed component, responsive wrapper, error fallback | membership.io domain config |
| Resource Library | PDF and document attachments per module | File upload to Vercel Blob/S3, download links | Storage setup |
| Progress Tracking | Track which modules user has viewed/completed | Progress model, completion marking, progress bar | Module system |
| membership.io Sync | Server-side API integration for user access management | API client, sync on invite/deactivate, error handling with retry | membership.io Scale plan |

**Checkpoint Gate**:
- [ ] Time-gating verified (modules lock/unlock correctly)
- [ ] Video embeds work on mobile and desktop
- [ ] membership.io API sync tested end-to-end
- [ ] Resource downloads work across browsers
- [ ] Progress tracking accurate

---

### 9.4 Phase 4: Admin Dashboard

**Completion Criteria**: Coaches can manage users, view cohort analytics, receive automated alerts, and manage course content without developer intervention.

| Deliverable | Description | Technical Tasks | Dependencies |
|-------------|-------------|-----------------|--------------|
| User Management | Invite, view, activate/deactivate users | Admin user list, batch invite, status management | Phase 1 auth |
| Individual User Profiles | Deep-dive into any user's data | Admin user detail view, reuse dashboard charts | Phase 2 dashboard |
| Cohort Overview | Aggregate analytics for cohort performance | Cohort model, aggregation queries, overview charts | User management |
| Automated Alerts | Flags for at-risk users | Alert generation cron, admin alert UI, dismissal | Phase 2 notifications |
| Content Management | CRUD for course modules and resources | Admin CMS pages, rich text editor, file upload | Phase 3 modules |

**Checkpoint Gate**:
- [ ] Admin can complete full user lifecycle (invite → active → deactivated)
- [ ] Cohort metrics match manual calculations
- [ ] Automated alerts trigger correctly
- [ ] Content changes reflect immediately for users
- [ ] UAT with actual coach completed

## 10. Testing Strategy

### 10.1 Test Levels

| Level | Scope | Tools | Coverage Target |
|-------|-------|-------|-----------------|
| Unit | Business logic (scenario detection, compliance calc, score validation) | Vitest | 80%+ for business logic |
| Integration | API routes, database operations, auth flows | Vitest + test database | All API endpoints |
| E2E | Critical user workflows | Playwright | 5-8 critical paths |
| Accessibility | WCAG 2.1 AA compliance | axe-core + Playwright | All pages |

### 10.2 Test Scenarios

#### Critical Path 1: User Registration & First Tracking Entry
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Admin sends invitation to email | Invitation email received with registration link |
| 2 | User clicks registration link | Registration page displayed |
| 3 | User completes registration (email/password) | Account created, redirected to onboarding |
| 4 | User enters first HEC assessment | Assessment saved, HEC total displayed |
| 5 | User enters first body measurements | Measurements saved, "starting" baseline set |

#### Critical Path 2: Weekly Assessment with AIM Detection
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | User navigates to weekly assessment | Form displays with previous week's values as reference |
| 2 | User enters HEC scores (e.g., 5, 4, 6 = 15) | HEC total calculated, status = "Good" |
| 3 | User enters body measurements (weight down, inches down) | Change from previous displayed |
| 4 | User submits assessment | Scenario 1 detected and displayed |
| 5 | Modification guidance appears | "Scenario 1: HEC in check. Losing inches." guidance shown |

#### Critical Path 3: Daily Meal Tracking
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | User opens meal tracker for today | Day view with meal slots for their eating plan |
| 2 | User checks A, B, C for Meal 1 | Checkboxes saved |
| 3 | User rates post-meal HEC (2-3 hrs later) | HEC scores saved for Meal 1 |
| 4 | User switches to detailed mode | Notes field appears |
| 5 | User views monthly calendar | Color-coded compliance calendar displayed |

### 10.3 Performance Test Plan
- Load test: 100 concurrent users performing tracking operations for 10 minutes
- API response time: All endpoints respond within 500ms under load
- Dashboard query: Aggregation queries for 12 weeks of data complete in <1s

## 11. Deployment & Operations

### 11.1 Deployment Strategy
- **Strategy**: Vercel automatic deployments from main branch
- **Preview deployments**: Every PR gets a preview URL for testing
- **Production**: Push to main triggers production deployment
- **Rollback plan**: Vercel instant rollback to previous deployment

### 11.2 Environment Configuration
| Environment | Purpose | URL Pattern |
|-------------|---------|-------------|
| Development | Local dev | localhost:3000 |
| Preview | PR testing | *.vercel.app |
| Staging | Pre-production testing | staging.{domain} |
| Production | Live application | app.{domain} |

### 11.3 Monitoring & Alerting

| Metric | Threshold | Alert Channel |
|--------|-----------|---------------|
| Error rate | > 1% of requests | Email to admin |
| API latency P99 | > 2s | Vercel dashboard |
| Failed email delivery | > 5% failure rate | Email to admin |
| Database connection failures | Any | Email to admin |
| membership.io API errors | > 3 consecutive failures | Email to admin |

### 11.4 Scheduled Jobs (Vercel Cron)

| Job | Schedule | Purpose |
|-----|----------|---------|
| Weekly tracking reminders | Monday 8:00 AM (user timezone) | Email users who haven't logged this week |
| Inactive user alerts | Daily 6:00 AM | Flag users with 7+ days of no tracking |
| HEC decline alerts | Weekly (after assessment window closes) | Flag users with 3+ weeks declining HEC |
| Invitation expiration | Daily midnight | Mark expired invitations |
| Module unlock check | Daily midnight | Trigger notifications for newly unlocked modules |

## 12. Dependencies

### 12.1 Technical Dependencies

| Dependency | Owner | Status | Risk if Delayed |
|------------|-------|--------|-----------------|
| membership.io Scale plan activation | Healthy Free Life | Required for Phase 3 | Video embedding blocked; can proceed with Phases 1-2 |
| membership.io domain configuration | Healthy Free Life | Required for Phase 3 | Video embeds won't play; fallback to direct links |
| Vercel account setup | Healthy Free Life | Required for Phase 1 | Deployment blocked |
| Domain name | Healthy Free Life | Required before production launch | Can use Vercel subdomain for testing |
| Resend account | Healthy Free Life | Required for Phase 1 (magic links, invitations) | Email auth and invitations blocked |
| Google OAuth credentials | Healthy Free Life | Required for Phase 1 (Google sign-in) | Google sign-in unavailable; email/pw and magic link still work |

## 13. Risks & Mitigations

| Risk | Impact | Likelihood | Mitigation Strategy |
|------|--------|------------|---------------------|
| membership.io API instability (legacy domain) | Medium | Medium | Centralize API config, implement retry logic, monitor for errors, plan migration path |
| membership.io pricing changes | Medium | Low | Evaluate self-hosted video alternatives as contingency |
| Low user adoption of digital tracking | High | Medium | Invest in onboarding UX, make tracking take <30 seconds, gamification elements |
| Coaches resist new workflow | Medium | Low | Involve coaches early in design, provide training, demonstrate time savings |
| Health data privacy incident | High | Low | Follow security best practices, minimize stored PII, implement access logging |
| Scope creep during implementation | Medium | High | Strict phase gating, MVP-first approach, checkpoint gates between phases |

## 14. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| 1 | Which PostgreSQL provider to use (Supabase, Neon, Vercel Postgres)? | Dev team | Phase 1 start | Evaluate based on pricing, DX, and feature set |
| 2 | Which ORM to use (Prisma vs Drizzle)? | Dev team | Phase 1 start | Evaluate based on type safety, migration support, and performance |
| 3 | Exact domain name for the production app? | Healthy Free Life | Before Phase 1 launch | Needed for membership.io domain restriction config |
| 4 | membership.io API base URL stability (searchie.io vs membership.io)? | Dev team | Phase 3 start | Test and verify during Phase 3 spike |

## 15. Appendix

### 15.1 Glossary

| Term | Definition |
|------|------------|
| HEC | Hunger, Energy, and Cravings — three hormonal signals rated on 1-10 scales. Combined score indicates metabolic balance. |
| AIM | Assess, Investigate, Modify — the three-step process for interpreting tracking data and adjusting the eating plan |
| Vitality | Six non-scale health markers (sleep, mood, skin, digestion, pain, stress management) rated weekly |
| 3-2-1 Plan | Standard eating plan: 3 meals, 2 with starch, 1 without, plus a protein snack |
| 4-2-2 Plan | Exerciser eating plan: 4 meals, 2 with veggies only, 2 with starch |
| 3:3 Plan | Weight maintenance plan: 3 meals, all with starch, plus a protein snack |
| Column A/B/C/D | Food categories: A = Protein, B = Greens/Fiber, C = Fats/Oils, D = Carbs/Starch |
| Prepare Phase | Initial phase of the program where users establish baselines (HEC + vitality only, no weight/measurement expectations) |
| Reboot Phase | Main phase where users begin the full tracking and modification process |
| Scenario | One of 4 AIM outcomes based on HEC status (in check / out of check) and body change direction (losing / not losing) |
| Cohort | A group of users enrolled at the same time, progressing through the program together |
| membership.io | Video hosting platform (formerly Searchie.io) where course videos are hosted |

### 15.2 References

- Metabolic Reboot course PDFs (located in `pdfs/` directory):
  - Tracking Your Results guide (HEC, measurements, vitality instructions)
  - Metabolic Reboot: Become a Metabolic Detective (AIM process, 4 scenarios)
  - Metabolic Reboot Curriculum Overview (eating plans, food formula, meal plates)
  - Metabolic Reboot Tracker (weekly tracking spreadsheet template)
  - Metabolic Reboot Meal Tracker 3:2:1 / 4:2:2 / 3:3 (daily meal tracking template)
  - Metabolic Reboot Meal Tracker 4:2:2 (exerciser-specific daily tracker)
- membership.io API Documentation: `https://app.searchie.io/api/v2/`
- membership.io Help Center: Integration and embedding guides
- Auth.js Documentation: `https://authjs.dev/`
- Recharts Documentation: `https://recharts.org/`
- shadcn/ui Documentation: `https://ui.shadcn.com/`
- WCAG 2.1 AA Guidelines: `https://www.w3.org/WAI/WCAG21/quickref/`

### 15.3 Agent Recommendations (Accepted)

*The following recommendations were suggested based on industry best practices and accepted during the interview:*

1. **Authentication**: Auth.js (NextAuth v5) with PostgreSQL adapter
   - Rationale: Natively supports all three required auth methods with first-class Next.js integration; handles token management, session security, and CSRF protection out of the box
   - Applies to: User authentication (Section 5.1)

2. **Visualization**: Recharts
   - Rationale: React-native charting library ideal for health metric visualization; composable API enables custom chart types (HEC gauges, measurement trends, vitality radar)
   - Applies to: Dashboard visualization (Section 5.7), all tracker history views

3. **Accessibility**: WCAG 2.1 AA compliance
   - Rationale: Diverse user audience with varying abilities; building accessibility in from day one is significantly cheaper than retrofitting
   - Applies to: All user-facing features (Sections 5.1-5.10)

4. **UI System**: Tailwind CSS + shadcn/ui
   - Rationale: Provides accessible, customizable form primitives (sliders, number inputs, date pickers) essential for health tracking; fully ownable as source code
   - Applies to: All UI components, design system foundation

### 15.4 Change Log

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-02-22 | Claude (SDD Tools) | Initial version |

---

*Document generated by SDD Tools*
