# @olinfo/quizms

## 5.5.1

### Patch Changes

- [#120](https://github.com/olimpiadi-informatica/quizms/pull/120) [`72b740e`](https://github.com/olimpiadi-informatica/quizms/commit/72b740e88c16fe97ac3764c3964559dd7f90baea) Thanks [@Alenygam](https://github.com/Alenygam)! - A contest with no `matching_rules` no longer reports every student as entered more than once when finalizing the school.

- [#128](https://github.com/olimpiadi-informatica/quizms/pull/128) [`ce52afb`](https://github.com/olimpiadi-informatica/quizms/commit/ce52afb94a41286864649bf504984da45f121727) Thanks [@franfill1](https://github.com/franfill1)! - Compile Asymptote figures as vector SVGs on Linux instead of rasterizing them at 720 DPI via `-tex pdflatex`, and add an inactivity timeout with automatic retries when fetching remote statements.

- [#127](https://github.com/olimpiadi-informatica/quizms/pull/127) [`d43ad4f`](https://github.com/olimpiadi-informatica/quizms/commit/d43ad4f2840cba339b8d3265707b8b551c4ef331) Thanks [@franfill1](https://github.com/franfill1)! - Fix blank-page crash on iPadOS/Safari caused by `Buffer` usage in `hash()`, lower minimum supported Safari version to 16.4, handle iOS/iPadOS WebKit third-party browsers in `BrowserCheck`, disable fullscreen enforcement on iOS/iPadOS devices (including desktop-mode touch iPads) and when `document.fullscreenEnabled` is `false`, and wrap startup in a top-level `ErrorBoundary`.

## 5.5.0

### Minor Changes

- [#116](https://github.com/olimpiadi-informatica/quizms/pull/116) [`d16e71a`](https://github.com/olimpiadi-informatica/quizms/commit/d16e71a110c492abd46e3104f9abebc023baeab0) Thanks [@franfill1](https://github.com/franfill1)! - Show an inline SVG flag next to the two-letter language code in the language picker.

## 5.4.0

### Minor Changes

- [#115](https://github.com/olimpiadi-informatica/quizms/pull/115) [`f93aeb4`](https://github.com/olimpiadi-informatica/quizms/commit/f93aeb440e7e18f8f0ed92779212143fd19ef5bb) Thanks [@Alenygam](https://github.com/Alenygam)! - Students can no longer be readmitted to the contest after submitting, and submission requests are approved with a confirmation code.
  - Removed the "Reopen contest" action of the teacher table, with the `teacherReopenStudent` API and the `reopenStudent` prop of `TeacherProvider`.
  - In `teacher_approval` mode, the student is shown a 3-digit code when requesting the submission: the teacher must enter it to approve the request, as for the access requests. `approveSubmission` now takes the code as third argument, and `teacherApproveSubmission` requires it.
  - Access request codes are now always 3 digits (they could be `1000`).

### Patch Changes

- [#115](https://github.com/olimpiadi-informatica/quizms/pull/115) [`f93aeb4`](https://github.com/olimpiadi-informatica/quizms/commit/f93aeb440e7e18f8f0ed92779212143fd19ef5bb) Thanks [@Alenygam](https://github.com/Alenygam)! - The confirmation code of a submission request is now shown in a dialog in the middle of the screen, instead of at the top of the page where the student might not see it. The "Waiting for the teacher" button in the navbar also shows the code, and opens the dialog again.

## 5.3.0

### Minor Changes

- [#106](https://github.com/olimpiadi-informatica/quizms/pull/106) [`2fa3776`](https://github.com/olimpiadi-informatica/quizms/commit/2fa37763a3cc263eceda95f802f773e85f955765) Thanks [@Alenygam](https://github.com/Alenygam)! - Submitting a contest no longer shortens the student's participation window. The submission is now recorded in the new `status`, `submittedAt` and `submittedBy` fields of the student, so the time allotted to the student is kept.
  - Teachers can reopen the contest of a student who submitted by mistake, as long as the student's time is not over (new `teacherReopenStudent` API and optional `reopenStudent` prop of `TeacherProvider`).
  - The teacher table has a new "Status" column for online contests (not started, in progress, submitted, time expired), and the export includes the status, submission time and who submitted.
  - The student context exposes the new `phase` field. `getStudentPhase`, `isStudentTerminated` and `useStudentPhase` are exported.

- [#106](https://github.com/olimpiadi-informatica/quizms/pull/106) [`2fa3776`](https://github.com/olimpiadi-informatica/quizms/commit/2fa37763a3cc263eceda95f802f773e85f955765) Thanks [@Alenygam](https://github.com/Alenygam)! - Added the `teacher_approval` termination mode for online contests (`onlineSettings.terminationMode`, default `immediate`).
  - When the student finishes, the test is locked and waits for the teacher, who can approve the submission or send the test back. The student's time keeps running in the meantime.
  - Teachers see the requests in a new "Submission requests" panel of the dashboard and in the status column of the table (new `teacherApproveSubmission` and `teacherRejectSubmission` APIs and optional `approveSubmission` and `rejectSubmission` props of `TeacherProvider`).
  - Requests still pending at the end of the contest are recorded as submitted when the scores are computed.
  - The student context exposes the new `locked` field (true while waiting for the teacher and after the end of the test), used by the answer components to disable the inputs.
  - Training always ends the test immediately.

### Patch Changes

- [#104](https://github.com/olimpiadi-informatica/quizms/pull/104) [`779d9fc`](https://github.com/olimpiadi-informatica/quizms/commit/779d9fcb2cf3b17d4abcceae4413b81b1f9714c4) Thanks [@franfill1](https://github.com/franfill1)! - Fixed client-side answer validation in the teacher table:
  - Closed answers (multiple choice and multiple response) entered by teachers are no longer rejected as invalid due to AG Grid valueParser object coercion.
  - Answer values are now properly normalized from parsed answer objects and raw strings.

- [#107](https://github.com/olimpiadi-informatica/quizms/pull/107) [`b256b15`](https://github.com/olimpiadi-informatica/quizms/commit/b256b15881bc8f69a0d523a6f29bae6e136e3a06) Thanks [@franfill1](https://github.com/franfill1)! - Allow teachers to insert students without immediately assigning a variant and to clear variants in the teacher table:
  - In contests with variants, newly inserted students are no longer automatically assigned the default variant.
  - Teachers can clear a student's assigned variant by emptying the variant cell.
  - Scores and submission calculations now safely handle students without an assigned variant.

## 5.2.2

### Patch Changes

- [#102](https://github.com/olimpiadi-informatica/quizms/pull/102) [`700d071`](https://github.com/olimpiadi-informatica/quizms/commit/700d071cbbb99183b8787f39b1b0617d59e93116) Thanks [@OgradL](https://github.com/OgradL)! - Generated only language-specific statement text and PDF files for multilingual contests, and limited PDF statement generation and Firebase imports to PDF variants.

## 5.2.1

### Patch Changes

- [#96](https://github.com/olimpiadi-informatica/quizms/pull/96) [`9e81a05`](https://github.com/olimpiadi-informatica/quizms/commit/9e81a05a3b7a5d13d3efac570e32a89c10a512d1) Thanks [@Alenygam](https://github.com/Alenygam)! - Fixed the students table and CSV export in the teacher portal ([#95](https://github.com/olimpiadi-informatica/quizms/issues/95)):
  
  - Answers are shown again in the students table and can be edited. The variant column shows the student's variant, and changing it recalculates the score with the new variant.
  - Numeric answers entered in the table are no longer always rejected as invalid, and answer tooltips show the answer instead of `[object Object]`.
  - Blockly answers are read-only in the table.
  - The CSV export contains the answers instead of `[object Object]`, in the same format accepted by the import.

## 5.2.0

### Minor Changes

- [#94](https://github.com/olimpiadi-informatica/quizms/pull/94) [`afdbc58`](https://github.com/olimpiadi-informatica/quizms/commit/afdbc58ac72fb0217717a89413648b51cf8845d1) Thanks [@Alenygam](https://github.com/Alenygam)! - The interface is translated in Italian and English, following the `languages` of the contests:
  
  - Students see the interface in the statement language. On the login, teacher and admin pages the language can be chosen from the navigation bar, among the languages of the contests; the choice is remembered in the browser (and can be set with `?lang=`). Languages without a translation use English.
  - Blockly (blocks, menus, toolbox categories, errors) is translated with the rest of the interface.
  - In `contests.toml`, `name`, `long_name`, `instructions` and the `label` and `pattern_help` of `user_data` can be tables with the text in each language, e.g. `name = { it = "Gara", en = "Contest" }`. Deploy the website and the Cloud Functions before importing a configuration that uses them. The admin page edits the instructions of multilingual contests in each language.
  - `pattern_help` has no default value in the configuration any more: without it, a default message in the interface language is shown.
  - API errors of the Cloud Functions are shown in the interface language: deploy the functions after updating.
  - Fixed statements not rendering when a client component of the statement bundle was exported with a name starting with `$`.
  
  `statementString` was removed from `@olinfo/quizms/utils`. The UI messages are in the new `@olinfo/quizms/i18n` entry; `UiLanguageProvider`, `useLocalize` and the language selectors are in `@olinfo/quizms/components`.

### Patch Changes

- [#91](https://github.com/olimpiadi-informatica/quizms/pull/91) [`358acd3`](https://github.com/olimpiadi-informatica/quizms/commit/358acd3f432265c5faf6c6817dbced3d3ee7ed08) Thanks [@Alenygam](https://github.com/Alenygam)! - Fixed bugs found by the new test suite:
  
  - Teachers could enter student data that doesn't match the field's pattern (e.g. a name with digits) in the students table and the CSV import: the pattern now has to match the whole value, as in the student form.
  - The results table shows `-` for blank answers, and the "Mostra risultati" and "Ricomincia" buttons have an accessible name.
  - Code blocks containing a backtick or ending with a backslash no longer break the statement compilation, and `${…}` in code blocks of languages other than pseudocode is no longer evaluated. In pseudocode, operators (e.g. `*` → `×`) are no longer replaced inside `{…}` expressions. Open answer solutions can contain backticks.
  - An empty `:::answers{.open}` fails with "Missing or invalid answers" instead of a `TypeError`.
  - Asymptote: arrays mixing integers and reals (e.g. `[1, 2.5]`) are declared as `real[]`, arrays mixing other types are rejected, and modules imported with `from X access Y;` or `import X as Y;` are watched.
  - Blockly: variables named like a custom block are renamed instead of overwriting the block.
  - Firebase: `quizms firebase export --submissions` works again (submissions now have an `id`), the score update no longer fails on absent or disabled students that had a score, and submissions of disabled students or of unauthenticated updates are no longer lost.
  - Training mode shows the contest header in the selected language (`header.<lang>.md`).
  
  `headerEntry` is now exported from `@olinfo/quizms/utils-node`.

## 5.1.0

### Minor Changes

- [#89](https://github.com/olimpiadi-informatica/quizms/pull/89) [`b55ddc5`](https://github.com/olimpiadi-informatica/quizms/commit/b55ddc5a33169c2c843f7b1b46abbecba484b7c0) Thanks [@Alenygam](https://github.com/Alenygam)! - Added multilingual statements. Configure `languages` (e.g. `["it", "en"]`, the first one is the default) in both the contests and the variants files, and translate each problem with a `question.<lang>.md` file next to `question.md`. Use `<Locale lang="en">…</Locale>` for translated text in `contest.mdx`, and `header.<lang>.md` next to `header.md` for the header.
  
  - `quizms variants` writes `statement.<lang>.txt` for every language (plus `statement.txt` for the default one), checks that every language has the same answers, and fails on missing translations. `quizms print` writes `statement.<lang>.pdf` (plus `statement.pdf`) with a translated footer. Both accept `--languages=<list>` to override the configured languages.
  - Students can switch language at any time from the navbar, without losing their answers. Firebase saves the choice on the student (`language`) through the new `studentSetLanguage` API function; the Firestore rules are unchanged; `quizms firebase import` checks that every language has its statements. Training mode keeps the choice in the page.
  - Teachers choose the language of the PDFs they download from the dashboard. `TeacherProvider`'s `getPdfStatements` receives the PDF file name as an optional third argument.
  - `quizms dev` adds the same language selector and falls back to the default language, with a warning, for missing translations. The variant picker keeps its selection when switching language.
  - Blockly's built-in blocks and the default toolbox categories follow the statement language (Italian or English).
  - Contests with a single language are unchanged. See the new "Languages" page of the documentation.
  
  Also fixed `quizms dev` returning 404 for pages with query parameters, and Blockly losing up to 5 seconds of unsaved blocks when the workspace unmounts.

### Patch Changes

- [#71](https://github.com/olimpiadi-informatica/quizms/pull/71) [`59c7b72`](https://github.com/olimpiadi-informatica/quizms/commit/59c7b72ad8c9c0fe96044b8e1df3f6e88b78074d) Thanks [@Alenygam](https://github.com/Alenygam)! - Fixed deleting or importing students failing when the score can't be computed (score was saved as undefined).

- [#69](https://github.com/olimpiadi-informatica/quizms/pull/69) [`fd23f6a`](https://github.com/olimpiadi-informatica/quizms/commit/fd23f6adb955ddcf4eb4a1661a21c635c482bee9) Thanks [@Alenygam](https://github.com/Alenygam)! - Fixed pdfVariants mandatory in schools, now defaults to []

## 5.0.4

### Patch Changes

- [#48](https://github.com/olimpiadi-informatica/quizms/pull/48) [`8af83a9`](https://github.com/olimpiadi-informatica/quizms/commit/8af83a93ae0cfdd3561dcb722e12ce4496ae452a) Thanks [@franfill1](https://github.com/franfill1)! - Define process.env.BASE_PATH in Vite builds
