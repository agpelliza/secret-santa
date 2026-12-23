import { askerAtPlay } from "@/app/_person/asker";
import { WriteWish } from "@/app/_person/WriteWish";

export default async function WishPage({ params }: { params: Promise<{ member: string; wish: string }> }) {
  return <WriteWish asker={await askerAtPlay(params)} params={params} />;
}
