import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { teamAvailable, teamMembers } from "@/lib/team.server";
import { TeamHeading } from "@/components/pages/TeamHeading";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  if (!teamAvailable(await headers())) notFound();
  const names = teamMembers();
  return <>
    <TeamHeading />
    <section className="page-section"><div className="container" style={{ textAlign: "center" }}>
      <ul style={{ listStyle: "none", padding: 0, margin: 0, fontSize: "1.25rem", lineHeight: 2.5 }}>
        {names.map((name, i) => <li key={i} dir="auto">{name}</li>)}
      </ul>
    </div></section>
  </>;
}
