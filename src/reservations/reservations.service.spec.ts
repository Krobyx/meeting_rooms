import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { ReservationsService } from './reservations.service';

describe('ReservationsService', () => {
  let service: ReservationsService;
  let tx: {
    room: { findUnique: jest.Mock };
    reservation: {
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
  };
  let prisma: {
    $transaction: jest.Mock;
    reservation: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      delete: jest.Mock;
      deleteMany: jest.Mock;
    };
  };

  beforeEach(async () => {
    tx = {
      room: { findUnique: jest.fn().mockResolvedValue({ id: 1 }) },
      reservation: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    prisma = {
      $transaction: jest.fn((cb: (client: typeof tx) => unknown) => cb(tx)),
      reservation: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReservationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<ReservationsService>(ReservationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('rejects reservation when endAt <= startAt', async () => {
    await expect(
      service.create(1, {
        roomId: 1,
        title: 'Test',
        startAt: '2026-05-01T10:00:00.000Z',
        endAt: '2026-05-01T10:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws ConflictException when room overlaps', async () => {
    tx.reservation.findFirst.mockResolvedValue({ id: 10 });

    await expect(
      service.create(1, {
        roomId: 1,
        title: 'Overlap',
        startAt: '2026-05-01T10:00:00.000Z',
        endAt: '2026-05-01T11:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('throws NotFoundException when room does not exist', async () => {
    tx.room.findUnique.mockResolvedValue(null);

    await expect(
      service.create(1, {
        roomId: 99,
        title: 'No room',
        startAt: '2026-05-01T10:00:00.000Z',
        endAt: '2026-05-01T11:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws ForbiddenException when USER updates another user reservation', async () => {
    tx.reservation.findUnique.mockResolvedValue({
      id: 5,
      userId: 2,
      roomId: 1,
      title: 'Other',
      startAt: new Date('2026-05-01T10:00:00.000Z'),
      endAt: new Date('2026-05-01T11:00:00.000Z'),
    });

    await expect(
      service.update(5, 1, 'USER', { title: 'Hacked' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('throws NotFoundException when deleting missing reservation', async () => {
    prisma.reservation.findUnique.mockResolvedValue(null);

    await expect(service.remove(123, 1, 'ADMIN')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
