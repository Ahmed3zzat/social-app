export const allMiddleware = (...funcs) => {
  return async (parent, args, context) => {
    let resolver = funcs[0];
    const [, ...middelwares] = funcs;
    for (const middleware of middelwares.reverse()) {
      resolver = middleware(resolver);
    }

    return resolver(parent, args, context)
  };
};
