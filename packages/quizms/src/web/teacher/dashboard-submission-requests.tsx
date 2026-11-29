import { Suspense, useRef, useState } from "react";

import { Trans, useLingui } from "@lingui/react/macro";
import { Form, Modal, NumberField, SubmitButton } from "@olinfo/react-components";
import { format } from "date-fns";
import { sortBy } from "lodash-es";
import { Check, X } from "lucide-react";

import { getStudentPhase, type Student } from "~/models";
import { useStudentPhase } from "~/web/student/phase";

import { useTeacher, useTeacherStudents } from "./context";

/**
 * Reject and approve buttons for a pending submission request. As for the access requests, the
 * teacher approves by entering the code shown on the student's screen.
 */
export function SubmissionRequestActions({ student }: { student: Student }) {
  const { t } = useLingui();
  const { approveSubmission, rejectSubmission } = useTeacher();
  const modalRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const name = [student.userData?.name, student.userData?.surname].filter(Boolean).join(" ");

  const reject = async () => {
    if (!rejectSubmission) return;
    setBusy(true);
    setError(undefined);
    try {
      await rejectSubmission(student.id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const approve = async ({ approvalCode }: { approvalCode: number }) => {
    await approveSubmission?.(student.id, approvalCode);
    modalRef.current?.close();
  };

  return (
    <div className="flex items-center gap-1" title={error}>
      {rejectSubmission && (
        <button
          type="button"
          className="btn btn-square btn-error btn-xs"
          disabled={busy}
          title={t`Send back`}
          onClick={reject}>
          <X size={14} />
          <span className="sr-only">
            <Trans>Send back</Trans>
          </span>
        </button>
      )}
      {approveSubmission && (
        <>
          <button
            type="button"
            className="btn btn-square btn-success btn-xs"
            disabled={busy}
            title={t`Approve submission`}
            onClick={() => modalRef.current?.showModal()}>
            <Check size={14} />
            <span className="sr-only">
              <Trans>Approve submission</Trans>
            </span>
          </button>
          <Modal ref={modalRef} title={t`Confirm`}>
            <p>
              <Trans>
                {name} wants to finish the test. To approve the submission, enter the confirmation
                code they were shown.
              </Trans>
            </p>
            <Form onSubmit={approve} className="!max-w-full">
              <NumberField
                field="approvalCode"
                label={t`Confirmation code`}
                placeholder={t`Enter code`}
              />
              {({ approvalCode }) => (
                <SubmitButton
                  disabled={approvalCode == null || approvalCode !== student.approvalCode}>
                  <Trans>Approve</Trans>
                </SubmitButton>
              )}
            </Form>
          </Modal>
        </>
      )}
      {error && <span className="text-xs text-error">{error}</span>}
    </div>
  );
}

function SubmissionRequestRow({ student }: { student: Student }) {
  // A request still pending when the window ends is no longer actionable.
  const phase = useStudentPhase(student);
  if (phase !== "pending_approval") return null;

  return (
    <tr>
      <td>{student.userData?.surname}</td>
      <td>{student.userData?.name}</td>
      <td>{student.terminationRequestedAt && format(student.terminationRequestedAt, "HH:mm")}</td>
      <td>
        <SubmissionRequestActions student={student} />
      </td>
    </tr>
  );
}

function SubmissionRequestListInner() {
  const { venue } = useTeacher();
  const [students] = useTeacherStudents();

  const pending = sortBy(
    students.filter(
      (s) => !s.disabled && s.token === venue.token && getStudentPhase(s) === "pending_approval",
    ),
    ["terminationRequestedAt"],
  );

  if (!pending.length) return <EmptyRow />;

  return pending.map((student) => <SubmissionRequestRow key={student.id} student={student} />);
}

function EmptyRow() {
  return (
    <tr>
      <td colSpan={4}>
        <Trans>No requests.</Trans>
      </td>
    </tr>
  );
}

export function SubmissionRequestList({ isStarted }: { isStarted: boolean }) {
  return (
    <div className="h-full overflow-auto rounded-lg border border-base-content/15">
      <table className="table table-pin-rows">
        <thead>
          <tr>
            <th>
              <Trans>Surname</Trans>
            </th>
            <th>
              <Trans>Name</Trans>
            </th>
            <th>
              <Trans>Requested at</Trans>
            </th>
            <th className="w-24" />
          </tr>
        </thead>
        <tbody>
          {isStarted ? (
            <Suspense fallback={<EmptyRow />}>
              <SubmissionRequestListInner />
            </Suspense>
          ) : (
            <EmptyRow />
          )}
        </tbody>
      </table>
    </div>
  );
}
