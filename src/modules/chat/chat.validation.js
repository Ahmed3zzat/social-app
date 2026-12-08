import Joi from "joi";
import { isValidOBJ } from "../../middleware/validation.middleware.js";

// ==================== Get Chat ====================
export const getChatSchema = Joi.object({
  friendId: Joi.custom(isValidOBJ).required(),
}).required();

// ==================== Send Message ====================
export const sendMessageSchema = Joi.object({
  friendId: Joi.custom(isValidOBJ).required(),
  content: Joi.string().trim().min(2),
}).required();
