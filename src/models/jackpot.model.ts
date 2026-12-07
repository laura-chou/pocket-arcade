import "dotenv/config";
import mongoose, { Schema, Model } from "mongoose";

import { isNullOrEmpty } from "../common/utils";
import { RESPONSE_MESSAGE } from "../common/constants";

const collectionName = process.env.COLLECTION_JACKPOT;

if (isNullOrEmpty(collectionName)) {
  throw new Error(RESPONSE_MESSAGE.ENV_ERROR);
}

export interface IJackpot {
  bonus: number
  date: Date
}

const jackpotSchema = new Schema<IJackpot>({
  bonus: {
    type: Number,
    required: true
  },
  date: {
    type: Date,
    required: true
  }
}, {
  versionKey: false,
  collection: collectionName
});

const Jackpot: Model<IJackpot> =
  (mongoose.models[collectionName as string] as Model<IJackpot> | undefined)
  ?? mongoose.model<IJackpot>(collectionName as string, jackpotSchema);

export default Jackpot;
