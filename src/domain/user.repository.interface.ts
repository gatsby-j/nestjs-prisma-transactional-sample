import { User } from './user';
import { Prisma } from '../generated/prisma/client';

export const USER_REPOSITORY_TOKEN = 'UserRepository';

export interface UserRepositoryInterface {
  findById(id: User['id'], tx?: Prisma.TransactionClient): Promise<User | undefined>;
  save(user: User, tx?: Prisma.TransactionClient): Promise<void>;
}
