import { prisma } from "@/lib/prisma";
import { STAFF_ROLES } from "@/lib/roles";
import { todayMx } from "@/lib/finance";
import { Avatar } from "@/components/avatar";
import { BirthdayCard } from "./birthday-card";

/** Banner de cumpleaños: aparece arriba, solo ese día, para el equipo interno. Sin fecha de nacimiento ni edad. */
export async function BirthdayBanner({ meId }: { meId: string }) {
  const today = todayMx();
  const year = Number(today.slice(0, 4));
  const people = await prisma.user.findMany({
    where: { active: true, role: { in: [...STAFF_ROLES] }, birthday: today.slice(5) },
    select: { id: true, name: true, photoUrl: true, birthdayReceived: { where: { year }, orderBy: { createdAt: "asc" }, select: { id: true, body: true, fromUserId: true, fromUser: { select: { id: true, name: true, photoUrl: true } } } } },
  });
  if (people.length === 0) return null;
  return (
    <div className="mb-5 space-y-4">
      {people.map((p) => (
        <BirthdayCard
          key={p.id} dayKey={`${p.id}-${today}`} personId={p.id} firstName={p.name.split(" ")[0]} isMe={p.id === meId}
          avatar={<Avatar name={p.name} userId={p.id} photoKey={p.photoUrl} size={88} className="!ring-4 !ring-white/80" />}
          messages={p.birthdayReceived.map((m) => ({
            id: m.id, body: m.body, mine: m.fromUserId === meId, fromName: m.fromUser.name,
            avatar: <Avatar name={m.fromUser.name} userId={m.fromUser.id} photoKey={m.fromUser.photoUrl} size={26} />,
          }))}
        />
      ))}
    </div>
  );
}
