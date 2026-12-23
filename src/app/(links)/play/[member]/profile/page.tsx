import { askerAtPlay } from "@/app/_person/asker";
import { OwnProfile, type Query } from "@/app/_person/OwnProfile";

export default async function ProfilePage({ params, searchParams }: { params: Promise<{ member: string }>; searchParams: Query }) {
  return <OwnProfile asker={await askerAtPlay(params)} query={searchParams} />;
}
