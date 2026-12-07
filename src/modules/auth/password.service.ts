import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import * as bcrypt from 'bcrypt';

/** bcrypt hash of a random string; used when email is unknown (timing mitigation). */
const DUMMY_BCRYPT_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

@Injectable()
export class PasswordService {
  hash(plain: string): Promise<string> {
    return argon2.hash(plain);
  }

  async verify(plain: string, storedHash: string): Promise<boolean> {
    if (storedHash.startsWith('$2')) {
      return bcrypt.compare(plain, storedHash);
    }
    try {
      return await argon2.verify(storedHash, plain);
    } catch {
      return false;
    }
  }

  dummyHash(): string {
    return DUMMY_BCRYPT_HASH;
  }
}
