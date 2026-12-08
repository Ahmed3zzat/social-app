import Chat from "../../DB/models/chat.model.js";
import User from "../../DB/models/user.model.js";

export const sendMessage = function (socket, io) {
  return async ({ message, to }) => {
    const friendId = to;
    const content = message;
    const currentUserId = socket.user._id;

    // 1. Find user
    const user = await User.findOne({
      _id: friendId,
      frezeed: false,
    });

    if (!user) {
      throw new Error("User not found", { cause: 404 });
    }

    // 2. Prevent sending message to yourself
    if (currentUserId.toString() === friendId.toString()) {
      throw new Error("You cannot send a message to yourself", {
        cause: 400,
      });
    }

    // 3. Find existing chat
    let chat = await Chat.findOne({
      users: {
        $all: [friendId, currentUserId],
        $size: 2,
      },
    });

    // 4. Create chat or add message
    if (!chat) {
      chat = await Chat.create({
        users: [friendId, currentUserId],
        messages: [
          {
            sender: currentUserId,
            content,
          },
        ],
      });
    } else {
      chat.messages.push({
        sender: currentUserId,
        content,
      });

      await chat.save();
    }
    socket.to(friendId).emit("successMessage", { message, from: socket.id });
  };
};
