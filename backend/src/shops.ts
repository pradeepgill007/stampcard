import {
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Response } from 'express';
import { isValidObjectId, type Model, type Types } from 'mongoose';
import { z } from 'zod';
import { Auth, hashPassword, setTemporaryPassword } from './auth.js';
import type { Card, Session, Shop } from './models.js';
import { appUrl } from './mail.js';
import { lookOf, stripVersion, templateByKey } from './templates.js';
import { syncCard, syncShop, walletAvailable } from './wallet.js';

export const ObjectIdParam = z.string().refine(isValidObjectId);

const ShopFields = z.object({
  name: z.string().trim().min(1).max(80),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  slots: z.number().int().min(4).max(18),
  reward: z.string().trim().min(1).max(120),
  stampShape: z.enum(['circle', 'square', 'rounded']),
  // icon keys like 'coffee' (frontend maps key -> emoji), '' for none
  stampIcon: z.string().regex(/^[a-z-]{0,20}$/),
  logoStamp: z.boolean().optional(),
  rewardIcon: z.string().regex(/^[a-z-]{0,20}$/),
  template: z
    .string()
    .refine((k) => k === '' || !!templateByKey(k))
    .optional(), // missing on create → schema default ''
  ownerEmail: z.string().trim().toLowerCase().email(),
});
const CreateShop = ShopFields.extend({ ownerPassword: z.string().min(8).max(200) });
const UpdateShop = ShopFields.partial().extend({
  ownerPassword: z.string().min(8).max(200).optional(),
});
const Logo = z.object({
  // data URL, e.g. "data:image/png;base64,...", max ~200 KB of image
  dataUrl: z
    .string()
    .max(280_000)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/),
});

/** Public view of a shop: what join pages and cards show. */
export function publicShop(s: Shop) {
  return {
    id: s._id.toString(),
    name: s.name,
    color: s.color,
    slots: s.slots,
    reward: s.reward,
    stampShape: s.stampShape ?? 'circle',
    stampIcon: s.stampIcon ?? '',
    logoStamp: s.logoStamp ?? false,
    rewardIcon: s.rewardIcon ?? '',
    template: s.template ?? '',
    look: lookOf(s),
    stripVersion: stripVersion(s),
    hasLogo: !!s.logo?.data,
    walletAvailable: walletAvailable(s),
    joinUrl: appUrl(`/join/${s._id.toString()}`),
  };
}

/** Fields that change the strip image. */
const DESIGN = ['color', 'slots', 'stampShape', 'stampIcon', 'logoStamp', 'rewardIcon', 'template'];

export const isDuplicate = (e: unknown) =>
  (e as { code?: number }).code === 11000;

@Controller('admin/shops')
@Auth('admin')
export class AdminShopsController {
  constructor(
    @InjectModel('Shop') private shops: Model<Shop>,
    @InjectModel('Card') private cards: Model<Card>,
    @InjectModel('Session') private sessions: Model<Session>,
  ) {}

  @Get()
  async list() {
    const [shops, counts] = await Promise.all([
      this.shops.find().sort({ name: 1 }),
      this.cards.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $group: { _id: '$shopId', count: { $sum: 1 } } },
      ]),
    ]);
    const customers = new Map(counts.map((c) => [c._id.toString(), c.count]));
    return shops.map((s) => ({
      ...publicShop(s),
      ownerEmail: s.ownerEmail,
      customers: customers.get(s._id.toString()) ?? 0,
    }));
  }

  @Post()
  async create(@Body({ schema: CreateShop }) body: z.infer<typeof CreateShop>) {
    const { ownerPassword, ...fields } = body;
    try {
      const shop = await this.shops.create({
        ...fields,
        ownerPasswordHash: await hashPassword(ownerPassword),
      });
      return publicShop(shop);
    } catch (e) {
      if (isDuplicate(e)) throw new ConflictException('ownerEmail taken');
      throw e;
    }
  }

  @Patch(':id')
  async update(
    @Param('id', { schema: ObjectIdParam }) id: string,
    @Body({ schema: UpdateShop }) body: z.infer<typeof UpdateShop>,
  ) {
    const { ownerPassword, ...fields } = body;
    try {
      const shop = await this.shops.findByIdAndUpdate(id, fields, { new: true });
      if (!shop) throw new NotFoundException();
      if (ownerPassword) await setTemporaryPassword(shop, ownerPassword, this.shops, this.sessions);
      if (walletAvailable(shop)) {
        syncShop(shop);
        if (DESIGN.some((k) => k in fields)) await this.syncPasses(shop);
      }
      return publicShop(shop);
    } catch (e) {
      if (isDuplicate(e)) throw new ConflictException('ownerEmail taken');
      throw e;
    }
  }

  @Put(':id/logo')
  async setLogo(
    @Param('id', { schema: ObjectIdParam }) id: string,
    @Body({ schema: Logo }) { dataUrl }: z.infer<typeof Logo>,
  ) {
    const [, contentType, b64] = /^data:([^;]+);base64,(.*)$/.exec(dataUrl)!;
    const shop = await this.shops.findByIdAndUpdate(
      id,
      { logo: { data: Buffer.from(b64, 'base64'), contentType } },
      { new: true },
    );
    if (!shop) throw new NotFoundException();
    if (walletAvailable(shop)) {
      syncShop(shop);
      if (shop.logoStamp) await this.syncPasses(shop); // the logo is on the strip too
    }
  }

  /**
   * Saved passes point at the old strip URL (?v=); give them the new design now.
   * ponytail: one PATCH per pass, fine for ~10 shops; batch or queue if a shop has thousands.
   */
  private async syncPasses(shop: Shop) {
    for (const card of await this.cards.find({ shopId: shop._id, walletAt: { $exists: true } })) {
      syncCard(card, shop);
    }
  }
}

@Controller('shops')
export class ShopsController {
  constructor(@InjectModel('Shop') private shops: Model<Shop>) {}

  @Get(':id')
  async get(@Param('id', { schema: ObjectIdParam }) id: string) {
    const shop = await this.shops.findById(id);
    if (!shop) throw new NotFoundException();
    return publicShop(shop);
  }

  @Get(':id/logo')
  async logo(
    @Param('id', { schema: ObjectIdParam }) id: string,
    @Res() res: Response,
  ) {
    const shop = await this.shops.findById(id, { logo: 1 });
    if (!shop?.logo?.data) throw new NotFoundException();
    res
      .type(shop.logo.contentType!)
      .set('Cache-Control', 'public, max-age=300')
      .send(shop.logo.data);
  }
}
