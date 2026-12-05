import Joi from "joi";

export const onePostSchema = Joi.object({
  id: Joi.string().trim().required().min(3),
});
export const allPostSchema =Joi.object({
  id: Joi.string().trim().required().min(3),
});
