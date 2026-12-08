import { Router } from "express";
import { asyncHandler } from "../../middleware/asyncHandler.js";
import authMiddleware from "../../middleware/Authentication.js";
import {
  acceptFriendRequest,
  cancelFriendRequest,
  confirmPassword,
  confirmUpdateEmail,
  deleteProfilePicture,
  deleteProfilePictureCloudnairy,
  getAllProfiles,
  getFriends,
  getReceivedFriendRequests,
  getSentFriendRequests,
  profile,
  rejectFriendRequest,
  removeFriend,
  sendFriendRequest,
  shareProfile,
  updateEmail,
  updateProfile,
  uploadCoverPictures,
  uploadProfilePicture,
  uploadProfilePictureCloudnairy,
} from "./user.service.js";
import {
  acceptFriendRequestSchema,
  cancelFriendRequestSchema,
  confirmPasswordSchema,
  confirmUpdateEmailSchema,
  rejectFriendRequestSchema,
  removeFriendSchema,
  sendFriendRequestSchema,
  shareProfileSchema,
  updateEmailSchema,
  updateUserSchema,
} from "./user.validation.js";
import { middleValidation } from "../../middleware/validation.middleware.js";
import {
  fileValidation,
  uploadFileDisk,
} from "../../utils/file uploading/multerUploading.js";
import { uploadCloud } from "../../utils/file uploading/multerCloud.js";

const router = Router();

router.get("/", asyncHandler(authMiddleware), asyncHandler(getAllProfiles));
router.get("/profile", asyncHandler(authMiddleware), asyncHandler(profile));

router.get(
  "/:id",
  asyncHandler(authMiddleware),
  middleValidation(shareProfileSchema),
  asyncHandler(shareProfile),
);

router.patch(
  "/update-profile",
  asyncHandler(authMiddleware),
  middleValidation(updateUserSchema),
  asyncHandler(updateProfile),
);

router.patch(
  "/update-email",
  asyncHandler(authMiddleware),
  middleValidation(updateEmailSchema),
  asyncHandler(updateEmail),
);

router.patch(
  "/confirm-update-email",
  asyncHandler(authMiddleware),
  middleValidation(confirmUpdateEmailSchema),
  asyncHandler(confirmUpdateEmail),
);

router.patch(
  "/confirmPassword",
  asyncHandler(authMiddleware),
  middleValidation(confirmPasswordSchema),
  asyncHandler(confirmPassword),
);

// Upload Profile Picture
router.patch(
  "/upload-profile-picture",
  asyncHandler(authMiddleware),
  uploadFileDisk(fileValidation.images, "profile-photos").single(
    "profilePicture",
  ),
  asyncHandler(uploadProfilePicture),
);

// Upload Cover Pictures
router.patch(
  "/upload-cover-pictures",
  asyncHandler(authMiddleware),
  uploadFileDisk(fileValidation.images, "cover-photos").array(
    "coverPictures",
    5,
  ),
  asyncHandler(uploadCoverPictures),
);

// Upload Cover Pictures
router.post(
  "/testFields",
  asyncHandler(authMiddleware),
  uploadFileDisk(fileValidation.images, "test-fields").fields([
    { name: "pets", maxCount: 3 },
    { name: "cars", maxCount: 5 },
  ]),
  (req, res, next) => {
    return res.json({ files: req.files });
  },
);

router.delete(
  "/profile-picture",
  asyncHandler(authMiddleware),
  asyncHandler(deleteProfilePicture),
);

// Upload Profile Picture With Cloud
router.post(
  "/upload-profile-picture-cloud",
  asyncHandler(authMiddleware),
  uploadCloud().single("profilePicture"),
  asyncHandler(uploadProfilePictureCloudnairy),
);

// delete folder from cloudnairy
router.delete(
  "/remove-profile-picture-cloud",
  asyncHandler(authMiddleware),
  uploadCloud().single("profilePicture"),
  asyncHandler(deleteProfilePictureCloudnairy),
);


// send friend request 
router.post("/friend-request/:friendId", 
  asyncHandler(authMiddleware),
  middleValidation(sendFriendRequestSchema),
  asyncHandler(sendFriendRequest)
)

// accept friend request
router.post("/accept-friend-request/:friendId", 
  asyncHandler(authMiddleware),
  middleValidation(acceptFriendRequestSchema),
  asyncHandler(acceptFriendRequest)
)


// reject friend request
router.patch(
  "/reject-friend-request/:friendId",
  asyncHandler(authMiddleware),
  middleValidation(rejectFriendRequestSchema),
  asyncHandler(rejectFriendRequest),
);

// cancel friend request
router.delete(
  "/cancel-friend-request/:friendId",
  asyncHandler(authMiddleware),
  middleValidation(cancelFriendRequestSchema),
  asyncHandler(cancelFriendRequest),
);


// remove friend
router.delete(
  "/friends/:friendId",
  asyncHandler(authMiddleware),
  middleValidation(removeFriendSchema),
  asyncHandler(removeFriend),
);

// get friends
router.get(
  "/friends",
  asyncHandler(authMiddleware),
  asyncHandler(getFriends),
);

// get received friend requests
router.get(
  "/friend-requests",
  asyncHandler(authMiddleware),
  asyncHandler(getReceivedFriendRequests),
);


// get sent friend requests
router.get(
  "/sent-friend-requests",
  asyncHandler(authMiddleware),
  asyncHandler(getSentFriendRequests),
);


export default router;
