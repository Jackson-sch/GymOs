import React from "react";
import { getClassesAction } from "@/lib/actions/classes-actions";
import { getTrainersAction } from "@/lib/actions/trainers-actions";
import { ClassesClient } from "./ClassesClient";

export default async function ClassesPage() {
  const [classesRes, trainersRes] = await Promise.all([
    getClassesAction(),
    getTrainersAction(),
  ]);

  const classes = classesRes.success ? (classesRes.data as any[]) : [];
  const trainers = trainersRes.success ? (trainersRes.data as any[]) : [];

  return (
    <div className="space-y-6 pb-10">
      <ClassesClient classes={classes} trainers={trainers} />
    </div>
  );
}
