import { db, isSqlConfigured } from './index.ts';
import { users } from './schema.ts';

interface InMemoryUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  createdAt: Date;
}

const memoryUsers = new Map<string, InMemoryUser>();
let nextMemoryUserId = 1;

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
  role = 'member'
) {
  if (!isSqlConfigured) {
    const existing = memoryUsers.get(uid);
    if (existing) {
      existing.email = email;
      if (displayName) existing.displayName = displayName;
      existing.role = role;
      return existing;
    }
    const created: InMemoryUser = {
      id: nextMemoryUserId++,
      uid,
      email,
      displayName: displayName || null,
      role,
      createdAt: new Date(),
    };
    memoryUsers.set(uid, created);
    return created;
  }

  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName || null,
        role,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(displayName ? { displayName } : {}),
          role,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Kullanıcı veritabanı kaydı oluşturulamadı.', { cause: error });
  }
}

export async function getUsers() {
  if (!isSqlConfigured) {
    return Array.from(memoryUsers.values());
  }

  try {
    return await db.select().from(users);
  } catch (error) {
    console.error('Database getUsers failed:', error);
    throw new Error('Kullanıcı listesi alınamadı.', { cause: error });
  }
}
