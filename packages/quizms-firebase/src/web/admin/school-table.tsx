import { Suspense, useCallback, useMemo } from "react";

import { useLingui } from "@lingui/react/macro";
import { AgGrid, Loading } from "@olinfo/quizms/components";
import type { Student, Venue } from "@olinfo/quizms/models";
import type {
  CellEditRequestEvent,
  ColDef,
  ICellRendererParams,
  ValueGetterParams,
} from "ag-grid-community";

import { adminSetVenueFinalized } from "~/web/common/api";
import { userConverter, venueConverter, websiteConverter } from "~/web/common/converters";
import { useCollection } from "~/web/hooks";
import { useCount } from "~/web/hooks/count";

import { useAdmin } from "./context";

export function SchoolTable() {
  const { t } = useLingui();
  const { contest, user } = useAdmin();

  const [venues] = useCollection("venues", venueConverter, {
    constraints: { contestId: contest.id },
  });
  const [teachers] = useCollection("users", userConverter, {
    constraints: { role: "teacher" },
  });
  const [websites] = useCollection("websites", websiteConverter);

  const teacherByUsername = useMemo(
    () => new Map(teachers.map((teacher) => [teacher.username, teacher])),
    [teachers],
  );

  const origin = useMemo(() => {
    const website = websites.find((w) => w.contests.includes(contest.id));
    return website?.origin ?? window.location.origin;
  }, [websites, contest.id]);

  const getLoginUrl = useCallback(
    (venue: Venue) => {
      const teacher = teacherByUsername.get(venue.schoolId);
      if (!teacher) return "";
      const basePath = process.env.NODE_ENV === "development" ? "/firebase/teacher" : "/teacher";
      const url = new URL(basePath, origin);
      url.searchParams.set("username", teacher.username);
      url.searchParams.set("password", teacher.password);
      return url.href;
    },
    [teacherByUsername, origin],
  );

  const colDefs = useMemo(
    (): ColDef[] => [
      {
        field: "schoolId",
        headerName: t`ID`,
        width: 150,
        filter: true,
      },
      {
        field: "name",
        headerName: t`Name`,
        minWidth: 200,
        flex: 1,
        filter: true,
      },
      {
        field: "count",
        headerName: t`Students`,
        width: 100,
        sortable: false,
        cellRenderer: ({ data }: ICellRendererParams<Venue>) => {
          if (!data) return;
          return (
            <Suspense>
              <Count venueId={data.id} />
            </Suspense>
          );
        },
      },
      {
        field: "finalized",
        headerName: t`Finalized`,
        width: 100,
        filter: true,
        cellDataType: "boolean",
        editable: true,
      },
      {
        colId: "loginUrl",
        headerName: t`Login URL`,
        minWidth: 250,
        flex: 1,
        sortable: false,
        valueGetter: ({ data }: ValueGetterParams<Venue>) => (data ? getLoginUrl(data) : ""),
        cellRenderer: ({ value }: ICellRendererParams<Venue, string>) =>
          value ? (
            <a href={value} target="_blank" rel="noreferrer" className="link">
              {value}
            </a>
          ) : null,
      },
    ],
    [t, getLoginUrl],
  );

  const onCellEditRequest = async (ev: CellEditRequestEvent) => {
    const venue = ev.data as Venue;
    if (ev.colDef.field === "finalized") {
      await adminSetVenueFinalized(user, { venueId: venue.id, finalized: ev.newValue });
    }
    ev.api.refreshCells({ force: true });
  };

  return (
    <Suspense fallback={<Loading />}>
      <div className="relative grow p-2">
        <div className="absolute inset-0">
          <AgGrid
            rowData={venues}
            getRowId={(row) => (row.data as Venue).id}
            columnDefs={colDefs}
            onCellEditRequest={onCellEditRequest}
          />
        </div>
      </div>
    </Suspense>
  );
}

function Count({ venueId }: { venueId: string }) {
  return useCount<Student>(`venues/${venueId}/students`, {
    constraints: { disabled: false },
  });
}
