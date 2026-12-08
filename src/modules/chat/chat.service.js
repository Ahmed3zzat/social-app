import Chat from "../../DB/models/chat.model.js";
import User from "../../DB/models/user.model.js";

// ==================== Get Chat ====================
export const getChat = async (req, res, next) => {
  const { friendId } = req.params;
  const currentUserId = req.user._id;

  // 1. Find user
  const user = await User.findOne({
    _id: friendId,
    frezeed: false,
  });

  if (!user) {
    return next(new Error("User not found", { cause: 404 }));
  }

  // 2. Prevent chatting with yourself
  if (currentUserId.toString() === friendId.toString()) {
    return next(new Error("You cannot chat with yourself", { cause: 400 }));
  }

  // 3. Find chat
  const chat = await Chat.findOne({
    users: {
      $all: [friendId, currentUserId],
      $size: 2,
    },
  }).populate({
    path: "users",
    select: "userName",
  });

  if (!chat) {
    return next(new Error("Chat not found", { cause: 404 }));
  }

  return res.status(200).json({
    success: true,
    results: {
      chat,
    },
  });
};

// ==================== Send Message ====================
export const sendMessage = async (req, res, next) => {
  const { friendId } = req.params;
  const { content } = req.body;
  const currentUserId = req.user._id;

  // 1. Find user
  const user = await User.findOne({
    _id: friendId,
    frezeed: false,
  });

  if (!user) {
    return next(new Error("User not found", { cause: 404 }));
  }

  // 2. Prevent sending message to yourself
  if (currentUserId.toString() === friendId.toString()) {
    return next(
      new Error("You cannot send a message to yourself", {
        cause: 400,
      }),
    );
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

  // 5. Populate chat data
  await chat.populate([
    {
      path: "users",
      select: "userName",
    },
    {
      path: "messages.sender",
      select: "userName",
    },
  ]);

  return res.status(201).json({
    success: true,
    results: {
      chat,
    },
  });
};
