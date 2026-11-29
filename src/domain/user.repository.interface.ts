import { User } from './user';

export const USER_REPOSITORY_TOKEN = 'UserRepository';

export interface UserRepositoryInterface {
  findById(id: User['id']): Promise<User | undefined>;
  save(user: User): Promise<void>;
}
