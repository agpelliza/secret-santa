import { askerAtPlay } from "@/app/_person/asker";
import { WriteWish } from "@/app/_person/WriteWish";

export default async function NewWishPage({ params }: { params: Promise<{ member: string }> }) {
  return <WriteWish asker={await askerAtPlay(params)} />;
}
