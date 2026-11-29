import { useLingui } from "@lingui/react/macro";
import type { ICellRendererParams } from "ag-grid-community";
import { format } from "date-fns";

import type { Student, StudentPhase } from "~/models";
import { useStudentPhase } from "~/web/student/phase";
import { useTeacher } from "~/web/teacher/context";
import { SubmissionRequestActions } from "~/web/teacher/dashboard-submission-requests";

export function StudentStatusCell({ data }: ICellRendererParams<Student>) {
  if (!data?.participationWindow) return null;
  return <StudentStatus student={data} />;
}

function StudentStatus({ student }: { student: Student }) {
  const { t } = useLingui();
  const { venue } = useTeacher();
  const phase = useStudentPhase(student);

  const labels: Record<StudentPhase, string> = {
    not_started: t`Not started`,
    ongoing: t`In progress`,
    pending_approval: t`Submission requested`,
    submitted: t`Submitted`,
    expired: t`Time expired`,
  };
  const badges: Record<StudentPhase, string> = {
    not_started: "badge-ghost",
    ongoing: "badge-success",
    pending_approval: "badge-warning",
    submitted: "badge-neutral",
    expired: "badge-neutral",
  };

  const submittedAt = student.submittedAt && format(student.submittedAt, "HH:mm");
  const tooltip =
    phase === "submitted" && submittedAt
      ? student.submittedBy === "teacher"
        ? t`Submitted by the teacher at ${submittedAt}`
        : t`Submitted by the student at ${submittedAt}`
      : undefined;

  return (
    <div className="flex h-full items-center gap-1" title={tooltip}>
      <span className={`badge badge-sm ${badges[phase]}`}>
        {labels[phase]}
        {phase === "submitted" && submittedAt && ` ${submittedAt}`}
      </span>
      {phase === "pending_approval" && !venue.finalized && (
        <SubmissionRequestActions student={student} />
      )}
    </div>
  );
}
