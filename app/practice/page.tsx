import Link from "next/link";
import { redirect } from "next/navigation";
import { createInitialState } from "../../lib/tutorEngine";
import { PracticePanel } from "../components/practice-panel";
import { TutorPanel } from "../components/tutor-panel";

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string | string[] }>;
}) {
  const { level } = await searchParams;
  if (level !== "beginner" && level !== "returning") redirect("/");

  return (
    <main className="practice-page">
      <div className="practice-heading">
        <Link href="/">← Back to lesson</Link>
        <h1>Binary Search practice</h1>
      </div>
      <div className="workspace">
        <PracticePanel />
        <TutorPanel key={level} initialState={createInitialState()} learnerLevel={level} />
      </div>
    </main>
  );
}
