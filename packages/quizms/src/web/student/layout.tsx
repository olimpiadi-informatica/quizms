import { type ReactNode, useEffect, useRef, useState } from "react";

import { Trans, useLingui } from "@lingui/react/macro";
import {
  Button,
  Dropdown,
  DropdownButton,
  DropdownItem,
  DropdownMenu,
  Navbar,
  NavbarBrand,
  NavbarContent,
} from "@olinfo/react-components";
import { addMilliseconds, isPast } from "date-fns";
import { sumBy } from "lodash-es";
import { FileChartColumn, Hourglass, LogOut, RotateCcw } from "lucide-react";

import { useUserAgent } from "~/utils";
import {
  ErrorBoundary,
  LanguageSelect,
  Progress,
  Prose,
  Timer,
  Title,
  useLocalize,
} from "~/web/components";

import { useStudent } from "./context";
import { CompletedModal, formatApprovalCode, PendingApprovalModal, SubmitModal } from "./modals";

export function StudentLayout({ children }: { children: ReactNode }) {
  const { t } = useLingui();
  const completedRef = useRef<HTMLDialogElement>(null);
  const submitRef = useRef<HTMLDialogElement>(null);
  const pendingRef = useRef<HTMLDialogElement>(null);

  const {
    contest,
    student,
    schema,
    reset,
    venue,
    phase,
    terminated,
    logout,
    enforceFullscreen,
    language,
    setLanguage,
  } = useStudent();

  const longName = useLocalize()(contest.longName);
  const answered = sumBy(Object.values(student.answers ?? {}), (s) => Number(s.value != null));
  const total = Math.max(schema ? Object.keys(schema).length : contest.problemIds.length, 1);
  const progress = Math.round((answered / total) * 100);

  const [warningDeadline, setWarningDeadline] = useState<Date | undefined>();
  const ua = useUserAgent();

  useEffect(() => {
    if (!enforceFullscreen || terminated) return;

    const interval = setInterval(() => {
      const isFullscreen = !!document.fullscreenElement || !ua.hasFullscreen;
      const isFocused =
        document.hasFocus() || (!ua.hasFullscreen && document.visibilityState === "visible");

      const key = `quizms_last_active_${student.uid}`;
      const now = new Date();

      if (isFullscreen && isFocused) {
        localStorage.setItem(key, now.toISOString());
        setWarningDeadline(undefined);
      } else {
        const lastActive = localStorage.getItem(key);
        const lastActiveTime = lastActive ? new Date(lastActive) : now;

        const deadlineDate = addMilliseconds(lastActiveTime, 10_500);
        setWarningDeadline(deadlineDate);

        if (isPast(deadlineDate)) {
          logout?.();
        }
      }
    }, 200);

    return () => clearInterval(interval);
  }, [enforceFullscreen, logout, student.uid, terminated, ua.hasFullscreen]);

  // In `teacher_approval` mode the test is over only when the teacher approves the request.
  const needsApproval = contest.onlineSettings?.terminationMode === "teacher_approval";
  const prevPhase = useRef(phase);
  useEffect(() => {
    if (prevPhase.current === "pending_approval" && phase === "submitted") {
      completedRef.current?.showModal();
    }
    prevPhase.current = phase;
  }, [phase]);

  // The code for the teacher is shown in a dialog as soon as the request is sent (and after a
  // reload), and hidden when the teacher answers. The fullscreen warning replaces the whole page,
  // dialog included: show it again afterwards.
  const showingWarning = !!warningDeadline && !terminated;
  // biome-ignore lint/correctness/useExhaustiveDependencies: reopen the dialog when it is mounted again after the fullscreen warning
  useEffect(() => {
    const modal = pendingRef.current;
    if (!modal) return;
    if (phase === "pending_approval" && !modal.open) {
      modal.showModal();
    } else if (phase !== "pending_approval" && modal.open) {
      modal.close();
    }
  }, [phase, showingWarning]);

  const submit = async () => {
    const modal = submitRef.current;
    if (!modal) return;

    modal.returnValue = "0";
    modal.showModal();
    await new Promise<void>((resolve) => {
      modal.onclose = () => resolve();
    });
    if (modal.returnValue === "1" && !needsApproval) {
      completedRef.current?.showModal();
    }
  };

  if (warningDeadline && !terminated) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-base-100 p-4 text-center">
        <div className="flex max-w-lg flex-col items-center gap-6">
          <h2 className="text-3xl font-bold">
            <Trans>Warning!</Trans>
          </h2>
          <p className="text-xl">
            <Trans>You cannot leave this page or exit full-screen mode.</Trans>
          </p>
          <div className="text-7xl font-black font-mono p-4">
            <Timer endTime={warningDeadline} hideMinutes />
          </div>
          {ua.hasFullscreen && !document.fullscreenElement && (
            <Button
              className="btn-warning btn-lg font-bold"
              onClick={() => document.documentElement.requestFullscreen()}>
              <Trans>Back to full screen</Trans>
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <Navbar color="bg-base-300 text-base-content">
        <NavbarBrand>
          <div className="flex items-center h-full font-bold">
            <Title />
          </div>
        </NavbarBrand>
        <NavbarContent>
          <div className="flex items-center gap-2">
            {setLanguage && contest.languages && (
              <LanguageSelect
                languages={contest.languages}
                value={language}
                onChange={setLanguage}
              />
            )}
            <Progress className="hidden w-20 sm:block" percentage={progress}>
              {progress}%
            </Progress>
            <div className="px-3">
              {terminated || !student.participationWindow ? (
                <span className="font-mono">00:00</span>
              ) : (
                <Timer endTime={student.participationWindow.end} noAnimation />
              )}
            </div>
            {terminated && reset ? (
              <>
                {schema && (
                  <div className="tooltip tooltip-bottom h-full" data-tip={t`Show results`}>
                    <Button
                      className="btn-primary btn-sm h-full"
                      onClick={() => completedRef.current?.showModal()}>
                      <FileChartColumn />
                      <span className="sr-only">
                        <Trans>Show results</Trans>
                      </span>
                    </Button>
                  </div>
                )}
                {reset && (
                  <div className="tooltip tooltip-bottom h-full" data-tip={t`Restart`}>
                    <Button className="btn-primary btn-sm h-full" onClick={reset}>
                      <RotateCcw />
                      <span className="sr-only">
                        <Trans>Restart</Trans>
                      </span>
                    </Button>
                  </div>
                )}
              </>
            ) : phase === "pending_approval" ? (
              <Button
                className="btn-warning btn-sm h-full"
                onClick={() => pendingRef.current?.showModal()}>
                <Hourglass size={16} />
                <Trans>Waiting for the teacher</Trans>
                {student.approvalCode !== undefined && (
                  <span className="font-mono">{formatApprovalCode(student.approvalCode)}</span>
                )}
              </Button>
            ) : (
              <Button
                className="btn-primary btn-sm h-full"
                disabled={
                  terminated ||
                  (process.env.NODE_ENV === "production" && !venue.participationWindow)
                }
                onClick={submit}>
                <Trans>Finish</Trans>
              </Button>
            )}
            <UserDropdown />
          </div>
        </NavbarContent>
      </Navbar>
      <div className="mx-auto flex w-full max-w-screen-xl grow flex-col p-4 pb-8">
        <ErrorBoundary>
          <CompletedModal ref={completedRef} />
          <SubmitModal ref={submitRef} />
          <PendingApprovalModal ref={pendingRef} />
          <Prose>
            {longName && <h1 className="text-pretty">{longName}</h1>}
            {children}
          </Prose>
        </ErrorBoundary>
      </div>
    </>
  );
}
StudentLayout.displayName = "StudentLayout";

function UserDropdown() {
  const { student, logout } = useStudent();

  const name = student.userData?.name as string;
  const surname = student.userData?.surname as string;

  return (
    <Dropdown className="dropdown-end">
      <DropdownButton>
        <div className="truncate uppercase">
          {name} {surname}
        </div>
      </DropdownButton>
      <DropdownMenu>
        <DropdownItem>
          <button type="button" className="flex justify-between gap-4" onClick={logout}>
            <Trans>Log out</Trans> <LogOut size={20} />
          </button>
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
}
UserDropdown.displayName = "UserDropdown";
