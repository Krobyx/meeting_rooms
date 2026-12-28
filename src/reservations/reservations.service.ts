import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';

@Injectable()
export class ReservationsService {
  constructor(private prisma: PrismaService) {}

  private toDate(value: string) {
    const d = new Date(value);
    if (isNaN(d.getTime()))
      throw new BadRequestException('Invalid date format');
    return d;
  }

  private async ensureRoomExists(
    tx: Prisma.TransactionClient,
    roomId: number,
  ) {
    const room = await tx.room.findUnique({
      where: { id: roomId },
      select: { id: true },
    });
    if (!room) throw new NotFoundException('Room not found');
  }

  private hasConflict(
    tx: Prisma.TransactionClient,
    roomId: number,
    startAt: Date,
    endAt: Date,
    ignoreId?: number,
  ) {
    return tx.reservation.findFirst({
      where: {
        ...(ignoreId ? { id: { not: ignoreId } } : {}),
        roomId,
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
      select: { id: true, startAt: true, endAt: true },
    });
  }

  private async runSerializable<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2034'
      ) {
        throw new ConflictException(
          'Room reservation conflict due to concurrent request, please retry',
        );
      }
      throw e;
    }
  }

  // CREATE: vsak prijavljen user
  async create(userId: number, dto: CreateReservationDto) {
    const startAt = this.toDate(dto.startAt);
    const endAt = this.toDate(dto.endAt);

    if (endAt <= startAt)
      throw new BadRequestException('endAt must be after startAt');

    // recurring
    if (dto.repeatWeeks && dto.repeatWeeks > 0) {
      return this.createRecurring(userId, dto, startAt, endAt);
    }

    return this.runSerializable(async (tx) => {
      await this.ensureRoomExists(tx, dto.roomId);

      const conflict = await this.hasConflict(tx, dto.roomId, startAt, endAt);
      if (conflict)
        throw new ConflictException(
          'Room is already reserved in that time slot',
        );

      return tx.reservation.create({
        data: { title: dto.title, roomId: dto.roomId, userId, startAt, endAt },
      });
    });
  }

  private async createRecurring(
    userId: number,
    dto: CreateReservationDto,
    startAt: Date,
    endAt: Date,
  ) {
    const weeks = dto.repeatWeeks ?? 1;
    const recurringId = randomUUID();

    await this.runSerializable(async (tx) => {
      await this.ensureRoomExists(tx, dto.roomId);

      // najprej preverimo vse termine znotraj iste serializirane transakcije
      for (let i = 0; i < weeks; i++) {
        const s = new Date(startAt);
        const e = new Date(endAt);
        s.setUTCDate(s.getUTCDate() + 7 * i);
        e.setUTCDate(e.getUTCDate() + 7 * i);

        const conflict = await this.hasConflict(tx, dto.roomId, s, e);
        if (conflict)
          throw new ConflictException(`Recurring conflict at week ${i + 1}`);
      }

      for (let i = 0; i < weeks; i++) {
        const s = new Date(startAt);
        const e = new Date(endAt);
        s.setUTCDate(s.getUTCDate() + 7 * i);
        e.setUTCDate(e.getUTCDate() + 7 * i);

        await tx.reservation.create({
          data: {
            title: dto.title,
            roomId: dto.roomId,
            userId,
            startAt: s,
            endAt: e,
            recurringId,
          },
        });
      }
    });

    return { recurringId, created: weeks };
  }

  findAll() {
    return this.prisma.reservation.findMany({
      orderBy: { startAt: 'asc' },
      include: {
        room: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  async findOne(id: number) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
      include: {
        room: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
    if (!reservation) throw new NotFoundException('Reservation not found');
    return reservation;
  }

  // UPDATE: USER samo svoje, ADMIN vse
  async update(
    id: number,
    userId: number,
    role: Role,
    dto: UpdateReservationDto,
  ) {
    return this.runSerializable(async (tx) => {
      const existing = await tx.reservation.findUnique({
        where: { id },
        select: {
          id: true,
          userId: true,
          roomId: true,
          startAt: true,
          endAt: true,
          title: true,
        },
      });
      if (!existing) throw new NotFoundException('Reservation not found');

      if (role !== 'ADMIN' && existing.userId !== userId) {
        throw new ForbiddenException('Not allowed');
      }

      const roomId = dto.roomId ?? existing.roomId;
      await this.ensureRoomExists(tx, roomId);

      const startAt = dto.startAt ? this.toDate(dto.startAt) : existing.startAt;
      const endAt = dto.endAt ? this.toDate(dto.endAt) : existing.endAt;

      if (endAt <= startAt)
        throw new BadRequestException('endAt must be after startAt');

      const conflict = await this.hasConflict(tx, roomId, startAt, endAt, id);
      if (conflict)
        throw new ConflictException(
          'Room is already reserved in that time slot',
        );

      return tx.reservation.update({
        where: { id },
        data: {
          title: dto.title ?? existing.title,
          roomId,
          startAt,
          endAt,
        },
      });
    });
  }

  // DELETE: USER samo svoje, ADMIN vse
  async remove(id: number, userId: number, role: Role) {
    const existing = await this.prisma.reservation.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });
    if (!existing) throw new NotFoundException('Reservation not found');

    if (role !== 'ADMIN' && existing.userId !== userId) {
      throw new ForbiddenException('Not allowed');
    }

    return this.prisma.reservation.delete({ where: { id } });
  }

  // DELETE SERIES: USER samo svoje, ADMIN vse
  async removeSeries(recurringId: string, userId: number, role: Role) {
    const existing = await this.prisma.reservation.findMany({
      where: { recurringId },
      select: { id: true, userId: true },
    });
    if (existing.length === 0)
      throw new NotFoundException('Reservation series not found');

    if (role !== 'ADMIN' && existing.some((r) => r.userId !== userId)) {
      throw new ForbiddenException('Not allowed');
    }

    return this.prisma.reservation.deleteMany({ where: { recurringId } });
  }
}
