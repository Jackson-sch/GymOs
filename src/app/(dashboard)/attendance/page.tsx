import React from "react";
import {
  getRecentAttendanceAction,
  getCurrentOccupancyAction,
  getAttendanceDashboardStatsAction,
} from "@/lib/actions/attendance-actions";
import { getMembersAction } from "@/lib/actions/members-actions";
import { AttendanceClient } from "./AttendanceClient";

export default async function AttendancePage() {
  const [attendanceRes, membersRes, occupancyRes, statsRes] = await Promise.all([
    getRecentAttendanceAction(),
    getMembersAction(),
    getCurrentOccupancyAction(),
    getAttendanceDashboardStatsAction(),
  ]);

  const history = attendanceRes.success ? (attendanceRes.data as any[]) : [];
  const members = membersRes.success ? (membersRes.data as any[]) : [];
  const occupancy = occupancyRes.success ? occupancyRes.count || 0 : 0;
  const stats = statsRes.success
    ? statsRes.stats
    : { totalToday: 0, birthdaysToday: 0, planDistribution: [] };

  return (
    <div className="space-y-6 pb-10">
      <AttendanceClient
        history={history}
        members={members}
        occupancy={occupancy}
        stats={stats}
      />
    </div>
  );
}
