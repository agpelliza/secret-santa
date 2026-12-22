import { askerAtGame } from "@/app/_person/asker";
import { WriteWish } from "@/app/_person/WriteWish";

export default async function NewWishPage({ params }: { params: Promise<{ id: string }> }) {
  return <WriteWish asker={await askerAtGame(params)} />;
}
