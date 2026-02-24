# Execution Plan

Task Execution ID: exec-session-20260223-183314
Tasks to execute: 39
Retry limit: 3 per task
Max parallel: 5 per wave
Total waves: 12

## WAVE 1 (1 task)
1. [#1] Initialize Next.js project with TypeScript, Tailwind CSS, and shadcn/ui

## WAVE 2 (2 tasks)
2. [#3] Build responsive app layout shell with mobile-first navigation — after [#1]
3. [#2] Set up PostgreSQL database and ORM with core schema migrations — after [#1]

## WAVE 3 (3 tasks)
4. [#4] Configure Auth.js with PostgreSQL adapter and multi-method sign-in — after [#1, #2]
5. [#24] Create Notification model and set up Resend email integration — after [#2]
6. [#27] Create course content data models and migrations — after [#2]

## WAVE 4a (5 tasks)
7.  [#7] Add auth middleware and role-based route protection — after [#4]
8.  [#5] Implement invite-only registration flow with token validation — after [#4]
9.  [#6] Build sign-in page with email/password, magic link, and Google OAuth — after [#3, #4]
10. [#17] Build user profile page with settings and eating plan selection — after [#3, #4]
11. [#25] Build in-app notification system with bell UI and notification center — after [#3, #24]

## WAVE 4b (2 tasks)
12. [#31] Implement membership.io API sync for user access management — after [#4, #27]
13. [#32] Build resource library with PDF upload and download — after [#27]

## WAVE 5a (5 tasks)
14. [#8] Implement weekly assessment API endpoints — after [#2, #7]
15. [#13] Implement meal tracking API endpoints — after [#2, #7]
16. [#10] Implement body measurement API endpoints — after [#2, #7]
17. [#28] Implement course module API endpoints with time-gating logic — after [#7, #27]
18. [#33] Build admin user management interface — after [#3, #7]

## WAVE 5b (1 task)
19. [#34] Implement admin invitation API endpoints — after [#2, #7]

## WAVE 6a (5 tasks)
20. [#19] Implement AIM scenario detection logic — after [#8, #10]
21. [#14] Implement eating plan compliance calculation logic — after [#13]
22. [#9] Build weekly HEC tracker UI with entry form and trend chart — after [#3, #8]
23. [#11] Build body measurements tracker UI with entry form and progress charts — after [#3, #10]
24. [#22] Implement dashboard data aggregation API endpoint — after [#8, #10, #13]

## WAVE 6b (3 tasks)
25. [#29] Build course module list and detail views — after [#3, #28]
26. [#12] Build vitality tracker UI with entry form, radar chart, and trend lines — after [#3, #8]
27. [#38] Build admin course content management interface — after [#3, #27, #28]

## WAVE 7a (5 tasks)
28. [#15] Build daily meal tracker view with ABCD checkbox grid and post-meal HEC — after [#3, #13, #14]
29. [#20] Build AIM scenario display and modification guidance — after [#19]
30. [#23] Build user dashboard with health trend visualizations — after [#3, #19, #22]
31. [#26] Implement scheduled notification cron jobs and coach alerts — after [#19, #24]
32. [#36] Implement cohort analytics API endpoint — after [#2, #19]

## WAVE 7b (2 tasks)
33. [#16] Build monthly meal compliance calendar view — after [#13, #14]
34. [#30] Implement membership.io video embedding with domain restriction — after [#29]

## WAVE 8 (5 tasks)
35. [#18] Add E2E tests for Phase 1 critical workflows — after [#5, #6, #9, #11, #15]
36. [#21] Build interactive AIM decision tree UI — after [#20]
37. [#35] Build admin individual user profile view — after [#3, #23]
38. [#37] Build admin cohort overview dashboard — after [#3, #36]
39. [#39] Build admin automated alerts dashboard — after [#3, #24, #26]
