import { eq, and, isNull, desc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users, emailVerificationTokens } from '../db/schema.js';
import { UserRolesEnum, UserStatusEnum } from '../utils/constants.js';
import { sendEmail, emailVerficationMailGen } from './email.services.js';
import { ApiError } from '../utils/api-error.js';
import { generateTemporaryToken } from '../utils/tokens.js';
import crypto from 'crypto';

async function verifyEmail(unhashedToken) {
  if (!unhashedToken) throw new ApiError(400, 'Verification token missing');

  const hashedToken = crypto.createHash('sha256').update(unhashedToken).digest('hex');

  const record = await db.query.emailVerificationTokens.findFirst({
    where: eq(emailVerificationTokens.tokenHash, hashedToken),
  });

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw ApiError.fromCode('LINK_EXPIRED');
  }

  await db.transaction(async (tx) => {
    const [user] = await tx.select().from(users).where(eq(users.id, record.userId));
    const nextStatus =
      user.role === UserRolesEnum.LSP ? UserStatusEnum.PENDING : UserStatusEnum.APPROVED;

    await tx
      .update(users)
      .set({ emailVerifiedAt: new Date(), status: nextStatus })
      .where(eq(users.id, user.id));

    await tx
      .update(emailVerificationTokens)
      .set({ usedAt: new Date() })
      .where(eq(emailVerificationTokens.id, record.id));
  });

  return { message: 'Email verified. You can now log in.' };
}

async function resendVerificationMail(email) {
  const generic = { message: 'If this account needs verification, a new email has been sent.' };

  const user = await db.query.users.findFirst({ where: eq(users.email, email) });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  if (user.emailVerifiedAt) {
    return 'email already verfied';
  }
  // Simple cooldown: one email per 60 seconds
  const latest = await db.query.emailVerificationTokens.findFirst({
    where: eq(emailVerificationTokens.userId, user.id),
    orderBy: desc(emailVerificationTokens.createdAt),
  });
  if (latest && Date.now() - latest.createdAt.getTime() < 60 * 1000) {
    throw ApiError.fromCode('LINK_INVALID');
  }

  const { unhashedToken, hashedToken, tokenExpiry } = generateTemporaryToken();
  await db.transaction(async (tx) => {
    await tx
      .delete(emailVerificationTokens)
      .where(
        and(eq(emailVerificationTokens.userId, user.id), isNull(emailVerificationTokens.usedAt)),
      );
    await tx.insert(emailVerificationTokens).values({
      userId: user.id,
      tokenHash: hashedToken,
      expiresAt: new Date(tokenExpiry),
    });
  });

  await sendEmail({
    email: user.email,
    subject: 'Please Verify your email',
    mailgenContent: emailVerficationMailGen(
      user?.name || user?.username,
      `${process.env.FRONTEND_URL}/verify-email/${unhashedToken}`,
    ),
  });
  return generic;
}

export { verifyEmail, resendVerificationMail };
