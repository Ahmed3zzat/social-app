import User from "../../DB/models/user.model.js";
import { decodedToken } from "../../utils/token/token.js";

export const isAuthenticated = (roles) => {
  return (resolver) => {
    return async (parent, args, context) => {
      const { authorization } = context;
      if (!authorization) {
        throw new Error("Authentication required", { cause: 401 });
      }
      const [bearer, token] = authorization.split(" ");

      if (bearer !== "Bearer" || !token) {
        throw new Error("Authentication required", { cause: 401 });
      }
      const decoded = decodedToken({ token });

      const user = await User.findById(decoded.id).select("-password").lean();

      if (!user) {
        throw new Error("User not found", { cause: 401 });
      }
      if (roles?.length && !roles.includes(user.role))
        throw new Error("Not Authorized", { cause: 401 });

      context.user = user;
      return resolver(parent, args, context);
    };
  };
};
