import "dotenv/config";

import { Model, model, Schema } from "mongoose";

import { RESPONSE_MESSAGE } from "../common/constants";
import { isNullOrEmpty } from "../common/utils";

if (isNullOrEmpty(process.env.COLLECTION_TURN_CHESS)) {
  throw new Error(RESPONSE_MESSAGE.ENV_ERROR);
}

export interface ITurnChess {
  character: number;
  player: string;
  score: number;
  spentTime: string;
  message: string;
  date: Date;
  submissionId?: string;
}

const turnChessSchema = new Schema<ITurnChess>({
  character: {
    type: Number,
    required: true
  },
  player: {
    type: String,
    required: true
  },
  score: {
    type: Number,
    required: true
  },
  spentTime: {
    type: String,
    required: true
  },
  message: {
    type: String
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
  collection: process.env.COLLECTION_TURN_CHESS
});

// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
const TurnChess: Model<ITurnChess> = model(process.env.COLLECTION_TURN_CHESS!, turnChessSchema);

export default TurnChess;