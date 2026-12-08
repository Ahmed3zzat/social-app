import { Types } from "mongoose";
import { model, Schema } from "mongoose";

const messageSchema = new Schema(
  {
    sender: { type: Types.ObjectId, ref: "User", required: true },
    content: {
      type: String,
      trim: true,
      required: true,
    },
  },
  { timestamps: true },
);

const chatSchema = new Schema(
  {
    users: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "User",
        },
      ],
      required: true,
      validate: {
        validator: function (value) {
          return (
            value.length === 2 &&
            new Set(value.map((id) => id.toString())).size === 2
          );
        },
        message: "A chat must contain exactly two different users!",
      },
    },
    messages: [messageSchema],
  },
  { timestamps: true },
);

const Chat = model("Chat", chatSchema);

export default Chat;
