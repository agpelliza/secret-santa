import { askerAtGame } from "@/app/_person/asker";
import { OwnProfile, type Query } from "@/app/_person/OwnProfile";

export default async function ProfilePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Query }) {
  return <OwnProfile asker={await askerAtGame(params)} query={searchParams} />;
}
