import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';

@Controller('reservations')
export class ReservationsController {
  constructor(private reservations: ReservationsService) {}

  // CREATE: vsak prijavljen user
  @Post()
  create(@Req() req: any, @Body() dto: CreateReservationDto) {
    return this.reservations.create(req.user.userId, dto);
  }

  @Get()
  findAll() {
    return this.reservations.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.reservations.findOne(id);
  }

  // UPDATE: user samo svoje, admin vse
  @Patch(':id')
  update(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReservationDto,
  ) {
    return this.reservations.update(id, req.user.userId, req.user.role, dto);
  }

  // DELETE: user samo svoje, admin vse
  @Delete(':id')
  remove(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.reservations.remove(id, req.user.userId, req.user.role);
  }

  // DELETE SERIES: user samo svoje, admin vse
  @Delete('series/:recurringId')
  removeSeries(@Req() req: any, @Param('recurringId') recurringId: string) {
    return this.reservations.removeSeries(
      recurringId,
      req.user.userId,
      req.user.role,
    );
  }
}
