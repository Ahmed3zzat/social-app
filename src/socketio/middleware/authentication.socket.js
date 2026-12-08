import User from "../../DB/models/user.model.js";
import { decodedToken } from "../../utils/token/token.js";

const socketAuth = async (socket, next) => {
const authorization = socket.handshake.auth?.authorization;


  if (!authorization) {
    return next(new Error("Authentication required"));
  }

  const [bearer, token] = authorization.split(" ");

  if (bearer !== "Bearer" || !token) {
    return next(new Error("Authentication required"));
  }

  const decoded = decodedToken({ token });

  const user = await User.findById(decoded.id).select("-password").lean();

  if (!user) {
    return next(new Error("User not found"));
  }

  socket.user = user;


  return next();
};

export default socketAuth;
