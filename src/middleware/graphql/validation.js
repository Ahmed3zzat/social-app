export const validation =
  (schema) => (resolver) => async (parent, args, context) => {
    const { error } = schema.validate(args, { abortEarly: false });
    if (error) {
      const messages = result.error.details.map((error) => error.message);
      throw new Error(messages.join(", "), { cause: 400 });
    }
    return resolver(parent, args, context);
  };
