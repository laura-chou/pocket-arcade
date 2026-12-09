import "dotenv/config";

import { Model, model, Schema } from "mongoose";

import { RESPONSE_MESSAGE } from "../common/constants";
import { isNullOrEmpty } from "../common/utils";

if (isNullOrEmpty(process.env.COLLECTION_RESCUE_MONEY)) {
  throw new Error(RESPONSE_MESSAGE.ENV_ERROR);
}

export interface IRescueMoney {
  player: string;
  money: string;
  date: Date;
  submissionId?: string;
}

const rescueMoneySchema = new Schema<IRescueMoney>({
  player: {
    type: String,
    required: true
  },
  money: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  submissionId: {
    type: String,
    required: false,
    trim: true,
    index: {
      unique: true,
      sparse: true
    }
  }
}, {
  versionKey: false,
  collection: process.env.COLLECTION_RESCUE_MONEY
});


// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
const RescueMoney: Model<IRescueMoney> = model<IRescueMoney>(process.env.COLLECTION_RESCUE_MONEY!, rescueMoneySchema);

export default RescueMoney;