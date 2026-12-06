import "dotenv/config";
import mongoose, { Model, Schema } from "mongoose";

export interface IJackpotTicket {
  ticketId: string;
  used: boolean;
  createdAt: Date;
  expiresAt: Date;
  usedAt?: Date;
}

const jackpotTicketSchema = new Schema<IJackpotTicket>({
  ticketId: {
    type: String,
    required: true,
    unique: true
  },
  used: {
    type: Boolean,
    required: true,
    default: false
  },
  createdAt: {
    type: Date,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  usedAt: {
    type: Date
  }
}, {
  versionKey: false,
  collection: process.env.COLLECTION_JACKPOT_TICKET || "jackpot_ticket"
});

jackpotTicketSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const JackpotTicket: Model<IJackpotTicket> =
  (mongoose.models.JackpotTicket as Model<IJackpotTicket> | undefined)
  ?? mongoose.model<IJackpotTicket>("JackpotTicket", jackpotTicketSchema);

export default JackpotTicket;
