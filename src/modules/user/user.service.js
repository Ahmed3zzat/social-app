import User, {
  defaultProfilePicture,
  defaultPublicId,
  defaultSecureUrl,
  providers,
} from "../../DB/models/user.model.js";
import { OTP } from "../../DB/models/otp.model.js";
import { compareHashFn } from "../../utils/hasing/hash.js";
import { emailEvent } from "../../utils/email/email.event.js";
import { subjects } from "../../utils/email/sendEmailFile.js";
import Randomstring from "randomstring";
import fs from "node:fs";
import path from "node:path";
import cloudinary from "../../utils/file uploading/cloudinary.config.js";
import { areFriends, requestExist } from "./helpers/checkFriends.js";

// ==================== Get All Profiles ====================

export const getAllProfiles = async (req, res, next) => {
  const users = await User.find({
    isActivated: true,
    isDeleted: false,
    frezeed: false,
  }).select("-password");

  return res.status(200).json({
    success: true,
    message: "Profiles retrieved successfully",
    data: users,
  });
};

// ==================== Share Specific Profile ====================

export const shareProfile = async (req, res, next) => {
  const { id } = req.params;

  const user = await User.findOne({
    _id: id,
    isActivated: true,
    isDeleted: false,
    frezeed: false,
  }).select("-password");

  if (!user) {
    return next(new Error("User Not Found!", { cause: 404 }));
  }

  return res.status(200).json({
    success: true,
    message: "Profile retrieved successfully",
    data: user,
  });
};

// ====================  Socket Profile ====================

export const profile = async (req, res, next) => {
  const user = await User.findById(req.user._id).populate("friends");

  if (!user) {
    return next(new Error("User Not Found!", { cause: 404 }));
  }

  return res.status(200).json({
    success: true,
    results: user,
  });
};

// ==================== Update Profile ====================

export const updateProfile = async (req, res, next) => {
  const { userName } = req.body;
  const { _id } = req.user;

  // 1. Find logged-in user
  const user = await User.findById(_id);

  if (!user) {
    return next(new Error("User Not Found!", { cause: 404 }));
  }

  // 2. Check account status
  if (user.isDeleted || user.frezeed || !user.isActivated) {
    return next(new Error("Account Is Not Available!", { cause: 403 }));
  }

  // 3. Update profile
  user.userName = userName;

  await user.save();

  return res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    data: {
      _id: user._id,
      userName: user.userName,
      email: user.email,
      role: user.role,
      provider: user.provider,
    },
  });
};

// ==================== Update Email ====================

export const updateEmail = async (req, res, next) => {
  const { email, newEmail, password } = req.body;
  const { _id } = req.user;

  // 1. Find logged-in user
  const user = await User.findById(_id);

  if (!user) {
    return next(new Error("User Not Found!", { cause: 404 }));
  }

  // 2. Check account status
  if (user.isDeleted || user.frezeed || !user.isActivated) {
    return next(new Error("Account Is Not Available!", { cause: 403 }));
  }

  // 3. Check provider
  if (user.provider !== providers.system) {
    return next(
      new Error(
        "Google accounts cannot change email using password authentication!",
        { cause: 400 },
      ),
    );
  }

  // 4. Verify current email
  if (user.email !== email) {
    return next(new Error("Current email is incorrect!", { cause: 400 }));
  }

  // 5. Check if new email is different
  if (newEmail === user.email) {
    return next(
      new Error("New email must be different from current email!", {
        cause: 400,
      }),
    );
  }

  // 6. Check if new email already exists
  const existingUser = await User.findOne({ email: newEmail });

  if (existingUser) {
    return next(new Error("Email Already Exists!", { cause: 409 }));
  }

  // 7. Verify current password
  const isPasswordMatched = await compareHashFn({
    plainText: password,
    hash: user.password,
  });

  if (!isPasswordMatched) {
    return next(new Error("Incorrect Password!", { cause: 401 }));
  }

  // 8. Generate OTP
  const otp = Randomstring.generate({
    length: 5,
    charset: "numeric",
  });

  // 9. Delete previous OTPs
  await OTP.deleteMany({ email: newEmail });

  // 10. Create OTP
  await OTP.create({
    email: newEmail,
    otp,
  });

  // 11. Send OTP
  emailEvent.emit("sendEmail", {
    email: newEmail,
    otp,
    subject: subjects.ACCOUNT_VERIFICATION,
  });

  return res.status(200).json({
    success: true,
    message: "OTP sent successfully to your new email",
  });
};

// ==================== Confirm Update Email ====================

export const confirmUpdateEmail = async (req, res, next) => {
  const { newEmail, otp } = req.body;
  const { _id } = req.user;

  // 1. Find logged-in user
  const user = await User.findById(_id);

  if (!user) {
    return next(new Error("User Not Found!", { cause: 404 }));
  }

  // 2. Check account status
  if (user.isDeleted || user.frezeed || !user.isActivated) {
    return next(new Error("Account Is Not Available!", { cause: 403 }));
  }

  // 3. Check provider
  if (user.provider !== providers.system) {
    return next(
      new Error("Google accounts cannot change email using this method!", {
        cause: 400,
      }),
    );
  }

  // 4. Check if new email is the same
  if (newEmail === user.email) {
    return next(
      new Error("This email is already associated with your account!", {
        cause: 400,
      }),
    );
  }

  // 5. Check if email already exists
  const existingUser = await User.findOne({ email: newEmail });

  if (existingUser) {
    return next(new Error("Email Already Exists!", { cause: 409 }));
  }

  // 6. Verify OTP
  const otpRecord = await OTP.findOne({
    email: newEmail,
    otp,
  });

  if (!otpRecord) {
    return next(new Error("Invalid OTP!", { cause: 400 }));
  }

  // 7. Update email
  user.email = newEmail;

  await user.save();

  // 8. Delete used OTP
  await OTP.deleteMany({ email: newEmail });

  return res.status(200).json({
    success: true,
    message: "Email updated successfully",
    data: {
      _id: user._id,
      userName: user.userName,
      email: user.email,
    },
  });
};

// ==================== Confirm Password ====================

export const confirmPassword = async (req, res, next) => {
  const { oldPassword, newPassword } = req.body;
  const { _id } = req.user;

  // 1. Find logged-in user
  const user = await User.findById(_id);

  if (!user) {
    return next(new Error("User Not Found!", { cause: 404 }));
  }

  // 2. Check account status
  if (user.isDeleted || user.frezeed || !user.isActivated) {
    return next(new Error("Account Is Not Available!", { cause: 403 }));
  }

  // 3. Check provider
  if (user.provider !== providers.system) {
    return next(
      new Error("Google accounts do not have a system password!", {
        cause: 400,
      }),
    );
  }

  // 4. Verify old password
  const isOldPasswordMatched = await compareHashFn({
    plainText: oldPassword,
    hash: user.password,
  });

  if (!isOldPasswordMatched) {
    return next(new Error("Old Password Is Incorrect!", { cause: 401 }));
  }

  // 5. Check if new password is different
  const isSamePassword = await compareHashFn({
    plainText: newPassword,
    hash: user.password,
  });

  if (isSamePassword) {
    return next(
      new Error("New password must be different from old password!", {
        cause: 400,
      }),
    );
  }

  // 6. Update password
  user.password = newPassword;

  await user.save();

  return res.status(200).json({
    success: true,
    message: "Password updated successfully",
  });
};

// ==================== Upload Profile Picture ====================

export const uploadProfilePicture = async (req, res, next) => {
  const { _id } = req.user;
  const file = req.file;

  if (!file) {
    return next(new Error("Please upload a profile picture", { cause: 400 }));
  }

  const user = await User.findById(_id);

  if (!user) {
    return next(new Error("User not found", { cause: 404 }));
  }

  user.profilePicture = file.path;

  await user.save();

  return res.status(200).json({
    success: true,
    message: "Profile picture uploaded successfully",
    data: {
      profilePicture: user.profilePicture,
    },
  });
};
// ==================== Upload Profile Picture Cloudnairy ====================

export const uploadProfilePictureCloudnairy = async (req, res, next) => {
  const { _id } = req.user;
  const file = req.file.path;
  const user = await User.findById(_id);

  if (!file) {
    return next(new Error("Please upload a profile picture", { cause: 400 }));
  }
  if (!user) {
    return next(new Error("User not found", { cause: 404 }));
  }

  const { public_id, secure_url } = await cloudinary.uploader.upload(file, {
    folder: `users/${user._id}/profile-pictures`,
  });

  user.profilePicture = { public_id, secure_url };
  await user.save();

  // "public_id": "xe4qer2eujvrlmorajty"

  return res.status(200).json({
    success: true,
    message: "Profile picture uploaded in Cloudnairy successfully",
    data: {
      user,
    },
  });
};

// ==================== Upload Cover Pictures ====================

export const uploadCoverPictures = async (req, res, next) => {
  const { _id } = req.user;
  const files = req.files;

  if (!files || files.length === 0) {
    return next(new Error("Please upload cover pictures", { cause: 400 }));
  }
  const user = await User.findById(_id);

  if (!user) {
    return next(new Error("User not found", { cause: 404 }));
  }

  const imagePaths = files.map((file) => file.path);

  user.coverPictures.push(...imagePaths);

  await user.save();

  return res.status(200).json({
    success: true,
    message: "Cover pictures uploaded successfully",
    data: {
      coverPictures: user.coverPictures,
    },
  });
};

// ==================== Delete Profile Picture ====================

export const deleteProfilePicture = async (req, res, next) => {
  const { _id } = req.user;

  const user = await User.findById(_id);

  if (!user) {
    return next(new Error("User not found", { cause: 404 }));
  }

  if (!user.profilePicture) {
    return next(new Error("No profile picture found", { cause: 404 }));
  }

  const pathPicture = path.resolve(process.cwd(), user.profilePicture);
  fs.unlinkSync(pathPicture);
  user.profilePicture = defaultProfilePicture;
  await user.save();
  return res.status(200).json({
    success: true,
    message: "Profile picture deleted successfully",
    data: {
      profilePicture: user.profilePicture,
    },
  });
};
// ==================== Delete Profile Picture ====================

export const deleteProfilePictureCloudnairy = async (req, res, next) => {
  const { _id } = req.user;
  const user = await User.findById(_id);

  if (!user) {
    return next(new Error("User not found", { cause: 404 }));
  }

  if (!user.profilePicture) {
    return next(new Error("No profile picture found", { cause: 404 }));
  }

  const resault = await cloudinary.uploader.destroy(
    user.profilePicture.public_id,
  );

  if (resault.result === "ok") {
    user.profilePicture = {
      public_id: defaultPublicId,
      secure_url: defaultSecureUrl,
    };
  }

  // const pathPicture = path.resolve(process.cwd(), user.profilePicture);
  // fs.unlinkSync(pathPicture);
  // user.profilePicture = defaultProfilePicture;
  await user.save();

  return res.status(200).json({
    success: true,
    message: "Profile picture deleted successfully",
    data: {
      resault,
    },
    user,
  });
};

// ==================== Send Friend Request ====================
export const sendFriendRequest = async (req, res, next) => {
  const { friendId } = req.params;
  const user = req.user;

  const receiver = await User.findById(friendId);

  if (!receiver) {
    return next(new Error("User not found", { cause: 404 }));
  }

  if (user._id.toString() === receiver._id.toString()) {
    return next(
      new Error("You cannot send a friend request to yourself", {
        cause: 400,
      }),
    );
  }

  if (areFriends(user, receiver)) {
    return next(new Error("You are already friends", { cause: 400 }));
  }

  if (requestExist(user, receiver)) {
    return next(new Error("Friend request already exists", { cause: 400 }));
  }

  receiver.friendRequests.push(user._id);

  await receiver.save();

  return res.status(201).json({
    success: true,
    message: "Friend request sent successfully",
  });
};

// ==================== Accept Friend Request ====================
export const acceptFriendRequest = async (req, res, next) => {
  const { friendId } = req.params;

  // 1. Get Mongoose Documents
  const [user, sender] = await Promise.all([
    User.findById(req.user._id),
    User.findById(friendId),
  ]);

  if (!user || !sender) {
    return next(new Error("User not found", { cause: 404 }));
  }

  // 2. Prevent accepting request from yourself
  if (user._id.toString() === sender._id.toString()) {
    return next(
      new Error("You cannot accept your own friend request", {
        cause: 400,
      }),
    );
  }

  // 3. Check friendship
  if (areFriends(user, sender)) {
    return next(new Error("You are already friends", { cause: 400 }));
  }

  // 4. Find incoming request
  const requestIndex = user.friendRequests.findIndex(
    (id) => id.toString() === sender._id.toString(),
  );

  if (requestIndex === -1) {
    return next(new Error("Friend request not found", { cause: 400 }));
  }

  // 5. Remove friend request
  user.friendRequests.splice(requestIndex, 1);

  // 6. Add each other to friends
  user.friends.push(sender._id);
  sender.friends.push(user._id);

  // 7. Save changes
  await Promise.all([user.save(), sender.save()]);

  return res.status(200).json({
    success: true,
    message: "Friend request accepted successfully",
  });
};

// ==================== Reject Friend Request ====================
export const rejectFriendRequest = async (req, res, next) => {
  const { friendId } = req.params;

  // 1. Get current user
  const user = await User.findById(req.user._id);

  if (!user) {
    return next(new Error("User not found", { cause: 404 }));
  }

  // 2. Find sender
  const sender = await User.findById(friendId);

  if (!sender) {
    return next(new Error("Sender not found", { cause: 404 }));
  }

  // 3. Prevent rejecting your own request
  if (user._id.toString() === sender._id.toString()) {
    return next(
      new Error("You cannot reject your own friend request", {
        cause: 400,
      }),
    );
  }

  // 4. Find incoming request
  const requestIndex = user.friendRequests.findIndex(
    (id) => id.toString() === sender._id.toString(),
  );

  if (requestIndex === -1) {
    return next(new Error("Friend request not found", { cause: 400 }));
  }

  // 5. Remove request
  user.friendRequests.splice(requestIndex, 1);

  // 6. Save changes
  await user.save();

  return res.status(200).json({
    success: true,
    message: "Friend request rejected successfully",
  });
};

// ==================== Cancel Friend Request ====================
export const cancelFriendRequest = async (req, res, next) => {
  const { friendId } = req.params;

  // 1. Get receiver
  const [user, receiver] = await Promise.all([
    User.findById(req.user._id),
    User.findById(friendId),
  ]);

  if (!user || !receiver) {
    return next(new Error("User not found", { cause: 404 }));
  }

  // 2. Prevent canceling request to yourself
  if (user._id.toString() === receiver._id.toString()) {
    return next(
      new Error("You cannot cancel a friend request to yourself", {
        cause: 400,
      }),
    );
  }

  // 3. Find sent request in receiver's friendRequests
  const requestIndex = receiver.friendRequests.findIndex(
    (id) => id.toString() === user._id.toString(),
  );

  if (requestIndex === -1) {
    return next(new Error("Friend request not found", { cause: 400 }));
  }

  // 4. Remove request
  receiver.friendRequests.splice(requestIndex, 1);

  // 5. Save receiver
  await receiver.save();

  return res.status(200).json({
    success: true,
    message: "Friend request canceled successfully",
  });
};

// ==================== Remove Friend ====================
export const removeFriend = async (req, res, next) => {
  const { friendId } = req.params;

  // 1. Get both users
  const [user, friend] = await Promise.all([
    User.findById(req.user._id),
    User.findById(friendId),
  ]);

  if (!user || !friend) {
    return next(new Error("User not found", { cause: 404 }));
  }

  // 2. Prevent removing yourself
  if (user._id.toString() === friend._id.toString()) {
    return next(new Error("You cannot remove yourself", { cause: 400 }));
  }

  // 3. Check friendship
  if (!areFriends(user, friend)) {
    return next(new Error("You are not friends", { cause: 400 }));
  }

  // 4. Remove friendship from both users
  user.friends.pull(friend._id);
  friend.friends.pull(user._id);

  // 5. Save changes
  await Promise.all([user.save(), friend.save()]);

  return res.status(200).json({
    success: true,
    message: "Friend removed successfully",
  });
};

// ==================== Get Friends ====================
export const getFriends = async (req, res, next) => {
  // 1. Find user and populate friends
  const user = await User.findById(req.user._id).populate({
    path: "friends",
    select: "userName",
  });

  if (!user) {
    return next(new Error("User not found", { cause: 404 }));
  }

  return res.status(200).json({
    success: true,
    results: user.friends.length,
    friends: user.friends,
  });
};

// ==================== Get Received Friend Requests ====================
export const getReceivedFriendRequests = async (req, res, next) => {
  // 1. Find user and populate friendRequests
  const user = await User.findById(req.user._id).populate({
    path: "friendRequests",
    select: "userName",
  });

  if (!user) {
    return next(new Error("User not found", { cause: 404 }));
  }

  return res.status(200).json({
    success: true,
    results: user.friendRequests.length,
    friendRequests: user.friendRequests,
  });
};

// ==================== Get Sent Friend Requests ====================
export const getSentFriendRequests = async (req, res, next) => {
  // 1. Find users who received a request from current user
  const sentRequests = await User.find({
    friendRequests: req.user._id,
  }).select("userName");

  return res.status(200).json({
    success: true,
    results: sentRequests.length,
    sentRequests,
  });
};
