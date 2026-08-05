import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type BoardDocument = Board & Document;

@Schema()
export class Board {
  @Prop({ required: true })
  title: string;

  @Prop()
  description: string;

  @Prop()
  dueDate: Date;

  @Prop({ required: true })
  userId: string;
}

export const BoardSchema = SchemaFactory.createForClass(Board);

BoardSchema.index({ userId: 1 });
