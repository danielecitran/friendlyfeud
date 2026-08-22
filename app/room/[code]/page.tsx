import { Room } from "./Room";

export default async function RoomPage({ params, searchParams }: PageProps<"/room/[code]">) {
  const { code } = await params;
  const sp = await searchParams;
  const name = typeof sp.name === "string" ? sp.name : "";
  const team = sp.team === "B" ? "B" : "A";
  return (
    <Room code={code.toUpperCase()} initialName={name} initialTeam={team} />
  );
}
