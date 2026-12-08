import { Router } from "express";
import { asyncHandler } from "../../middleware/asyncHandler.js";
import { middleValidation } from "../../middleware/validation.middleware.js";
import authMiddleware from "../../middleware/Authentication.js";
import { getChatSchema, sendMessageSchema } from "./chat.validation.js";
import { getChat, sendMessage } from "./chat.service.js";

const router = Router();

// get chat
router.get(
  "/:friendId",
  asyncHandler(authMiddleware),
  middleValidation(getChatSchema),
  asyncHandler(getChat),
);

// send message
router.post(
  "/message/:friendId",
  asyncHandler(authMiddleware),
  middleValidation(sendMessageSchema),
  asyncHandler(sendMessage),
);

export default router;
