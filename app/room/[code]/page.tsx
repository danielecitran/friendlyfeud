import { Room } from "./Room";

export default async function RoomPage({ params, searchParams }: PageProps<"/room/[code]">) {
  const { code } = await params;
  const sp = await searchParams;
  const name = typeof sp.name === "string" ? sp.name : "";
  const team = sp.team === "B" ? "B" : "A";
  const wantHost = sp.host === "1" || sp.host === "true";
  return (
    <Room code={code.toUpperCase()} initialName={name} initialTeam={team} initialWantHost={wantHost} />
  );
}
