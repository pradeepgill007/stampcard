import {
  applyDecorators,
  Body,
  CanActivate,
  Controller,
  createParamDecorator,
  ExecutionContext,
  Get,
  HttpCode,
  Injectable,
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
import type { Model, Types } from 'mongoose';
import {
  createHash,
  randomBytes,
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
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

const COOKIE = 'sid';
const SESSION_DAYS = 30;

function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
}

type Role = 'admin' | 'owner';
export type AuthedRequest = Request & {
  auth: { role: Role; shopId?: Types.ObjectId };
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
    if (!session || session.role !== role) throw new UnauthorizedException();
    req.auth = { role, shopId: session.shopId ?? undefined };
    return true;
  }
}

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
    const f = failures.get(body.email);
    if (f && f.count >= MAX_FAILURES && f.until > Date.now()) {
      throw new HttpException('Too many attempts', HttpStatus.TOO_MANY_REQUESTS);
    }

    let session: { role: Role; shopId?: Types.ObjectId } | undefined;
    if (
      body.email === process.env.ADMIN_EMAIL?.toLowerCase() &&
      process.env.ADMIN_PASSWORD &&
      sha256(body.password) === sha256(process.env.ADMIN_PASSWORD)
    ) {
      session = { role: 'admin' };
    } else {
      const shop = await this.shops.findOne({ ownerEmail: body.email });
      if (shop && (await verifyPassword(body.password, shop.ownerPasswordHash))) {
        session = { role: 'owner', shopId: shop._id };
      }
    }

    if (!session) {
      const count = (f && f.until > Date.now() ? f.count : 0) + 1;
      failures.set(body.email, { count, until: Date.now() + LOCK_MS });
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
    return { role: session.role };
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = readCookie(req, COOKIE);
    if (token) await this.sessions.deleteOne({ tokenHash: sha256(token) });
    res.clearCookie(COOKIE, { path: '/' });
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
