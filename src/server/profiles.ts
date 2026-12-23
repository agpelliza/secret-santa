// What people write about themselves. The server's own role can't read or write it: the
// database's functions answer only to the person's proof; see the migration.
import type { Wish } from "@/domain/profile";
import { db } from "./db";
import { isId } from "./ids";

/**
 * Someone in a game, and the one proof that whoever asks is them: the device that holds
 * their link or, for the organizer, the account that organizes the game.
 */
export type Asker = { member: string } & ({ device: Buffer | null; account: null } | { device: null; account: string });

export type Profile = { name: string; about: string | null; wishes: (Wish & { id: string })[] };

/** The profile of someone who plays in the asker's game, or null. */
export async function readProfile({ member, device, account }: Asker, person: string): Promise<Profile | null> {
  if (!isId(member) || !isId(person)) return null;
  const [row] = await db()`select app.read_profile(${person}::uuid, ${member}::uuid, ${device}::bytea, ${account}::uuid) as profile`;
  return row!.profile as Profile | null;
}

/** Saves the asker's text, already cleaned; an empty one deletes it. False if they may not. */
export async function saveAbout({ member, device, account }: Asker, about: string): Promise<boolean> {
  if (!isId(member)) return false;
  const [row] = await db()`select app.save_about(${member}::uuid, ${device}::bytea, ${account}::uuid, ${about}) as saved`;
  return row!.saved as boolean;
}

/** Adds or changes one of the asker's wishes. Null if they may not. */
export async function saveWish({ member, device, account }: Asker, id: string, { title, detail }: Wish): Promise<"saved" | "full" | null> {
  if (!isId(member) || !isId(id)) return null;
  const [row] = await db()`select app.save_wish(${member}::uuid, ${device}::bytea, ${account}::uuid, ${id}::uuid, ${title}, ${detail}) as answer`;
  return row!.answer as "saved" | "full" | null;
}

/** Deletes one of the asker's wishes, if it is still there. False if they may not. */
export async function deleteWish({ member, device, account }: Asker, id: string): Promise<boolean> {
  if (!isId(member) || !isId(id)) return false;
  const [row] = await db()`select app.delete_wish(${member}::uuid, ${device}::bytea, ${account}::uuid, ${id}::uuid) as deleted`;
  return row!.deleted as boolean;
}
