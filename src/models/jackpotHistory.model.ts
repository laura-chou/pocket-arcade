import "dotenv/config";
import mongoose, { Model, Schema } from "mongoose";

export interface IJackpotHistory {
  player: string;
  ticketId: string;
  number: number;
  winNumber: number;
  win: boolean;
  payout: number;
  jackpotBefore: number;
  jackpotAfter: number;
  date: Date;
}

const jackpotHistorySchema = new Schema<IJackpotHistory>({
  player: {
    type: String,
    required: true
  },
  ticketId: {
    type: String,
    required: true
  },
  number: {
    type: Number,
    required: true
  },
  winNumber: {
    type: Number,
    required: true
  },
  win: {
    type: Boolean,
    required: true
  },
  payout: {
    type: Number,
    required: true
  },
  jackpotBefore: {
    type: Number,
    required: true
  },
  jackpotAfter: {
    type: Number,
    required: true
  },
  date: {
    type: Date,
    required: true
  }
}, {
  versionKey: false,
  collection: process.env.COLLECTION_JACKPOT_HISTORY || "jackpot_history"
});

jackpotHistorySchema.index({ date: -1 });
jackpotHistorySchema.index({ win: 1, date: -1 });

const JackpotHistory: Model<IJackpotHistory> =
  (mongoose.models.JackpotHistory as Model<IJackpotHistory> | undefined)
  ?? mongoose.model<IJackpotHistory>("JackpotHistory", jackpotHistorySchema);

export default JackpotHistory;
