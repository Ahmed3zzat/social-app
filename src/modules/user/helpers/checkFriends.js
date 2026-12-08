export const areFriends = (user, friend) => {
  return (
    user.friends.some((id) => id.toString() === friend._id.toString()) ||
    friend.friends.some((id) => id.toString() === user._id.toString())
  );
};

export const requestExist = (user, friend) => {
  return (
    user.friendRequests.some((id) => id.toString() === friend._id.toString()) ||
    friend.friendRequests.some((id) => id.toString() === user._id.toString())
  );
};
