import {
  applyDecorators,
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  createParamDecorator,
  Delete,
  ExecutionContext,
  ForbiddenException,
  Get,
  HttpCode,
  Injectable,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  SetMetadata,
  HttpException,
  HttpStatus,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectModel } from '@nestjs/mongoose';
import type { Request, Response } from 'express';
import { Types, type Model } from 'mongoose';
import {
  createHash,
  randomBytes,
  randomInt,
  scrypt as scryptCb,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import type { Session, Shop } from './models.js';

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64);
  return `${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [salt, hex] = stored.split(':');
  const key = await scrypt(password, salt, 64);
  return timingSafeEqual(key, Buffer.from(hex, 'hex'));
}

export const randomToken = () => randomBytes(24).toString('base64url');

/** Easy to read out or type: no l/1, o/0, i. */
const TEMP_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const temporaryPassword = () =>
  Array.from({ length: 10 }, () => TEMP_CHARS[randomInt(TEMP_CHARS.length)]).join('');

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

const COOKIE = 'sid';
/** Set while the admin looks at a shop's owner app: the shop's id. Only counts with an admin login. */
const VIEW_COOKIE = 'view';
const VIEW_MS = 60 * 60_000;
const SESSION_DAYS = 30;

function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
}

type Role = 'admin' | 'owner';
export type AuthedRequest = Request & {
  auth: {
    role: Role;
    shopId?: Types.ObjectId;
    sessionId?: Types.ObjectId;
    viewOnly?: boolean; // the admin in an owner's view
    mustChangePassword?: boolean;
  };
};

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectModel('Session') private sessions: Model<Session>,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const role = this.reflector.get<Role>('role', ctx.getHandler()) ??
      this.reflector.get<Role>('role', ctx.getClass());
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token = readCookie(req, COOKIE);
    const session = token
      ? await this.sessions.findOne({
          tokenHash: sha256(token),
          expiresAt: { $gt: new Date() },
        })
      : null;
    if (session?.role === 'admin' && role === 'owner') {
      const shopId = readCookie(req, VIEW_COOKIE);
      if (!shopId || !/^[0-9a-f]{24}$/.test(shopId)) throw new UnauthorizedException();
      if (req.method !== 'GET') throw new ForbiddenException({ code: 'view_only' });
      req.auth = { role, shopId: new Types.ObjectId(shopId), viewOnly: true };
      return true;
    }
    if (!session || session.role !== role) throw new UnauthorizedException();
    const mustChangePassword = !!session.mustChangePassword;
    if (mustChangePassword && !this.reflector.get<boolean>(BEFORE_CHANGE, ctx.getHandler())) {
      throw new ForbiddenException({ code: 'change_password' });
    }
    req.auth = { role, shopId: session.shopId ?? undefined, sessionId: session._id, mustChangePassword };
    return true;
  }
}

const BEFORE_CHANGE = 'beforePasswordChange';
/** Also works for an owner who still has to replace a temporary password. */
export const BeforePasswordChange = () => SetMetadata(BEFORE_CHANGE, true);

export const Auth = (role: Role) =>
  applyDecorators(SetMetadata('role', role), UseGuards(SessionGuard));

/** The logged-in owner's shop. Only valid behind @Auth('owner'). */
export const ShopId = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<AuthedRequest>().auth.shopId!,
);

// ponytail: in-memory, per-process; resets on restart. Fine for one Render instance.
const failures = new Map<string, { count: number; until: number }>();
const MAX_FAILURES = 10;
const LOCK_MS = 15 * 60_000;

function lockedOut(key: string) {
  const f = failures.get(key);
  return !!f && f.count >= MAX_FAILURES && f.until > Date.now();
}

function addFailure(key: string) {
  const f = failures.get(key);
  failures.set(key, {
    count: (f && f.until > Date.now() ? f.count : 0) + 1,
    until: Date.now() + LOCK_MS,
  });
}

/**
 * The admin gives an owner a temporary password: ends every login of the shop
 * (a new password alone would leave them working) and lifts a login lock.
 */
export async function setTemporaryPassword(
  shop: Shop,
  password: string,
  shops: Model<Shop>,
  sessions: Model<Session>,
) {
  await shops.updateOne(
    { _id: shop._id },
    { ownerPasswordHash: await hashPassword(password), mustChangePassword: true },
  );
  await sessions.deleteMany({ shopId: shop._id });
  failures.delete(shop.ownerEmail);
}

const ChangePasswordBody = z.object({
  current: z.string().max(200).default(''),
  password: z.string().min(8).max(200),
});

const LoginBody = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

@Controller('auth')
export class AuthController {
  constructor(
    @InjectModel('Session') private sessions: Model<Session>,
    @InjectModel('Shop') private shops: Model<Shop>,
  ) {}

  @Post('login')
  @HttpCode(200)
  async login(
    @Body({ schema: LoginBody }) body: z.infer<typeof LoginBody>,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (lockedOut(body.email)) {
      throw new HttpException('Too many attempts', HttpStatus.TOO_MANY_REQUESTS);
    }

    let session: { role: Role; shopId?: Types.ObjectId; mustChangePassword?: boolean } | undefined;
    if (
      body.email === process.env.ADMIN_EMAIL?.toLowerCase() &&
      process.env.ADMIN_PASSWORD &&
      sha256(body.password) === sha256(process.env.ADMIN_PASSWORD)
    ) {
      session = { role: 'admin' };
    } else {
      const shop = await this.shops.findOne({ ownerEmail: body.email });
      if (shop && (await verifyPassword(body.password, shop.ownerPasswordHash))) {
        session = { role: 'owner', shopId: shop._id, mustChangePassword: shop.mustChangePassword };
      }
    }

    if (!session) {
      addFailure(body.email);
      throw new UnauthorizedException();
    }
    failures.delete(body.email);

    const token = randomToken();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
    await this.sessions.create({ ...session, tokenHash: sha256(token), expiresAt });
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      expires: expiresAt,
      path: '/',
    });
    res.clearCookie(VIEW_COOKIE, { path: '/' });
    return { role: session.role };
  }

  /** The owner picks a new password; other phones logged in to the shop are logged out. */
  @Post('password')
  @HttpCode(204)
  @Auth('owner')
  @BeforePasswordChange()
  async changePassword(
    @Req() req: AuthedRequest,
    @Body({ schema: ChangePasswordBody }) body: z.infer<typeof ChangePasswordBody>,
  ) {
    const { shopId, sessionId, mustChangePassword } = req.auth;
    const shop = await this.shops.findById(shopId);
    if (!shop) throw new UnauthorizedException();
    // Right after logging in with a temporary password there's no need to type it again.
    if (!mustChangePassword) {
      const key = `change:${shop._id.toString()}`;
      if (lockedOut(key)) throw new HttpException('Too many attempts', HttpStatus.TOO_MANY_REQUESTS);
      if (!(await verifyPassword(body.current, shop.ownerPasswordHash))) {
        addFailure(key);
        throw new ForbiddenException({ code: 'wrong_password' });
      }
      failures.delete(key);
    }
    if (await verifyPassword(body.password, shop.ownerPasswordHash)) {
      throw new BadRequestException({ code: 'same_password' });
    }
    shop.ownerPasswordHash = await hashPassword(body.password);
    shop.mustChangePassword = false;
    await shop.save();
    await this.sessions.deleteMany({ shopId, _id: { $ne: sessionId } });
    await this.sessions.updateOne({ _id: sessionId }, { mustChangePassword: false });
  }

  /** The admin opens a shop's owner app, to look only: SessionGuard refuses every change. */
  @Post('view/:shopId')
  @HttpCode(204)
  @Auth('admin')
  async view(
    @Param('shopId', { schema: z.string().regex(/^[0-9a-f]{24}$/) }) shopId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!(await this.shops.exists({ _id: shopId }))) throw new NotFoundException();
    res.cookie(VIEW_COOKIE, shopId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: VIEW_MS,
      path: '/',
    });
  }

  @Delete('view')
  @HttpCode(204)
  endView(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(VIEW_COOKIE, { path: '/' });
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = readCookie(req, COOKIE);
    if (token) await this.sessions.deleteOne({ tokenHash: sha256(token) });
    res.clearCookie(COOKIE, { path: '/' });
    res.clearCookie(VIEW_COOKIE, { path: '/' });
  }

  @Get('me')
  async me(@Req() req: Request) {
    const token = readCookie(req, COOKIE);
    const s = token
      ? await this.sessions.findOne({
          tokenHash: sha256(token),
          expiresAt: { $gt: new Date() },
        })
      : null;
    return s ? { role: s.role } : { role: null };
  }
}
