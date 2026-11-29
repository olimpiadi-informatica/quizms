---
"@olinfo/quizms": minor
"@olinfo/quizms-firebase": minor
---

Students can no longer be readmitted to the contest after submitting, and submission requests are approved with a confirmation code.
- Removed the "Reopen contest" action of the teacher table, with the `teacherReopenStudent` API and the `reopenStudent` prop of `TeacherProvider`.
- In `teacher_approval` mode, the student is shown a 3-digit code when requesting the submission: the teacher must enter it to approve the request, as for the access requests. `approveSubmission` now takes the code as third argument, and `teacherApproveSubmission` requires it.
- Access request codes are now always 3 digits (they could be `1000`).
